import json
import logging
import time
from datetime import timedelta

import anthropic
from django.conf import settings
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException

from .models import AssistantUsage, ChatConversation
from .tools import run_tool

logger = logging.getLogger(__name__)
CARD_TOOLS = ("search_workers", "get_worker")
MAX_CARDS = 3
BUSY_FOR = timedelta(minutes=3)


class AssistantOff(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "The assistant is not available right now."
    default_code = "assistant_off"


class DailyLimitReached(APIException):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_detail = "You have used all your assistant messages for today."
    default_code = "assistant_daily_limit"


class AssistantBusy(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "The assistant is still answering your last message."
    default_code = "assistant_busy"


_client = None


def client():
    global _client
    if _client is None:
        _client = anthropic.Anthropic(
            api_key=settings.ANTHROPIC_API_KEY, timeout=60.0, max_retries=2
        )
    return _client


def uses_gemini():
    return settings.ASSISTANT_PROVIDER == "gemini"


def _provider_ready():
    if uses_gemini():
        return bool(settings.GEMINI_API_KEY)
    return bool(
        settings.ANTHROPIC_API_KEY
        and settings.ASSISTANT_AGENT_ID
        and settings.ASSISTANT_ENVIRONMENT_ID
    )


def assistant_enabled():
    return bool(settings.ASSISTANT_ENABLED and _provider_ready())


def assistant_mode():
    if assistant_enabled():
        return "ai"
    return "demo" if settings.ASSISTANT_DEMO else "off"


def start_demo_turn(user):
    if assistant_mode() != "demo":
        raise AssistantOff()
    _count_message(user)


def used_today(user):
    usage = AssistantUsage.objects.filter(user=user, day=timezone.localdate()).first()
    return usage.messages if usage else 0


def remaining_today(user):
    return max(0, settings.ASSISTANT_DAILY_LIMIT - used_today(user))


@transaction.atomic
def _count_message(user):
    usage, _ = AssistantUsage.objects.select_for_update().get_or_create(
        user=user, day=timezone.localdate()
    )
    if usage.messages >= settings.ASSISTANT_DAILY_LIMIT:
        raise DailyLimitReached()
    AssistantUsage.objects.filter(pk=usage.pk).update(messages=F("messages") + 1)


def _new_conversation(user, now):
    if uses_gemini():
        return ChatConversation.objects.create(
            user=user, session_id="gemini", busy_until=now + BUSY_FOR, last_used_at=now
        )
    session = client().beta.sessions.create(
        agent=settings.ASSISTANT_AGENT_ID,
        environment_id=settings.ASSISTANT_ENVIRONMENT_ID,
        title=f"ShebaNearBD user {user.pk}",
        metadata={"user_id": str(user.pk), "role": user.role},
        budget={
            "type": "limit",
            "max_list_cost": {
                "amount": str(settings.ASSISTANT_SESSION_BUDGET_CENTS),
                "currency": "USD",
            },
        },
    )
    return ChatConversation.objects.create(
        user=user, session_id=session.id, busy_until=now + BUSY_FOR, last_used_at=now
    )


def _claim(conversation, now):
    free = Q(busy_until__isnull=True) | Q(busy_until__lt=now)
    claimed = ChatConversation.objects.filter(free, pk=conversation.pk).update(
        busy_until=now + BUSY_FOR
    )
    if not claimed:
        raise AssistantBusy()
    return conversation


def start_turn(user):
    if not assistant_enabled():
        raise AssistantOff()
    now = timezone.now()
    conversation = ChatConversation.objects.filter(user=user, is_closed=False).first()
    if conversation and conversation.busy_until and conversation.busy_until > now:
        raise AssistantBusy()
    _count_message(user)
    if conversation and not conversation.is_stale(now):
        return _claim(conversation, now)
    if conversation:
        ChatConversation.objects.filter(pk=conversation.pk).update(is_closed=True)
    try:
        return _new_conversation(user, now)
    except anthropic.APIError as error:
        logger.warning("Assistant session could not start: %s", type(error).__name__)
        raise AssistantOff() from error


def start_over(user):
    ChatConversation.objects.filter(user=user, is_closed=False, busy_until__isnull=True).update(
        is_closed=True
    )


def _finish(conversation, closed):
    ChatConversation.objects.filter(pk=conversation.pk).update(
        busy_until=None, last_used_at=timezone.now(), is_closed=closed
    )


def _delta_text(event):
    content = getattr(getattr(event, "delta", None), "content", None)
    return getattr(content, "text", "") if getattr(content, "type", "") == "text" else ""


def _message_text(event):
    return "".join(block.text for block in event.content if block.type == "text")


def _card_ids(name, result):
    if name == "search_workers":
        return [worker["id"] for worker in result.get("workers", [])]
    if name == "get_worker" and "id" in result:
        return [result["id"]]
    return []


def _answer_tool(user, conversation, event, cards):
    result = run_tool(user, event.name, event.input)
    if event.name in CARD_TOOLS:
        for worker_id in _card_ids(event.name, result):
            if worker_id not in cards:
                cards.append(worker_id)
    client().beta.sessions.events.send(
        session_id=conversation.session_id,
        events=[
            {
                "type": "user.custom_tool_result",
                "custom_tool_use_id": event.id,
                "content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False)}],
            }
        ],
    )


def _run(user, conversation, text, cards):
    session_id = conversation.session_id
    deadline = time.monotonic() + settings.ASSISTANT_TURN_SECONDS
    with client().beta.sessions.events.stream(
        session_id=session_id, event_deltas=["agent.message"]
    ) as stream:
        client().beta.sessions.events.send(
            session_id=session_id,
            events=[
                {
                    "type": "user.message",
                    "content": [{"type": "text", "text": f"[role: {user.role}]\n{text}"}],
                }
            ],
        )
        for event in stream:
            if time.monotonic() > deadline:
                yield {"type": "error", "code": "assistant_timeout"}
                return True
            kind = event.type
            if kind == "event_delta":
                piece = _delta_text(event)
                if piece:
                    yield {"type": "delta", "id": event.event_id, "text": piece}
            elif kind == "agent.message":
                yield {"type": "message", "id": event.id, "text": _message_text(event)}
            elif kind == "agent.custom_tool_use":
                _answer_tool(user, conversation, event, cards)
            elif kind == "session.status_idle":
                reason = event.stop_reason.type
                if reason == "requires_action":
                    continue
                if reason == "budget_reached":
                    yield {"type": "error", "code": "assistant_session_limit"}
                    return True
                return reason != "end_turn"
            elif kind == "session.status_terminated":
                return True
    return True


def stream_turn(user, conversation, text):
    cards = []
    closed = True
    try:
        closed = yield from _run(user, conversation, text, cards)
    except anthropic.APIError as error:
        logger.warning("Assistant turn failed: %s", type(error).__name__)
        yield {"type": "error", "code": "assistant_unavailable"}
    finally:
        _finish(conversation, closed)
    if cards:
        yield {"type": "workers", "ids": cards[:MAX_CARDS]}
    yield {"type": "done"}
