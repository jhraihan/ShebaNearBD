import logging

import requests
from django.conf import settings
from django.utils import timezone

from .models import ChatConversation
from .prompts import SYSTEM_PROMPT
from .tools import TOOL_DEFINITIONS, run_tool

logger = logging.getLogger(__name__)
API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
MAX_TOOL_ROUNDS = 5
HISTORY_TURNS = 10
MAX_CARDS = 3
CARD_TOOLS = ("search_workers", "get_worker")


class GeminiError(Exception):
    def __init__(self, status):
        super().__init__(f"Gemini returned {status}")
        self.status = status


def _declaration(tool):
    declaration = {"name": tool["name"], "description": tool["description"]}
    if tool["input_schema"]["properties"]:
        declaration["parametersJsonSchema"] = tool["input_schema"]
    return declaration


DECLARATIONS = [_declaration(tool) for tool in TOOL_DEFINITIONS]


def _generate(contents):
    response = requests.post(
        API_URL.format(model=settings.GEMINI_MODEL),
        headers={"x-goog-api-key": settings.GEMINI_API_KEY},
        json={
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": contents,
            "tools": [{"functionDeclarations": DECLARATIONS}],
        },
        timeout=40,
    )
    if response.status_code != 200:
        raise GeminiError(response.status_code)
    return response.json()


def _model_content(data):
    candidates = data.get("candidates") or []
    content = candidates[0].get("content") if candidates else None
    return content or {"role": "model", "parts": []}


def _card_ids(name, result):
    if name == "search_workers":
        return [worker["id"] for worker in result.get("workers", [])]
    if name == "get_worker" and "id" in result:
        return [result["id"]]
    return []


def _answer_calls(user, calls, cards):
    parts = []
    for call in calls:
        result = run_tool(user, call.get("name"), call.get("args") or {})
        if call.get("name") in CARD_TOOLS:
            cards.extend(i for i in _card_ids(call["name"], result) if i not in cards)
        response = {"name": call.get("name"), "response": {"output": result}}
        if call.get("id"):
            response["id"] = call["id"]
        parts.append({"functionResponse": response})
    return {"role": "user", "parts": parts}


def _reply(user, contents, cards):
    for _ in range(MAX_TOOL_ROUNDS):
        content = _model_content(_generate(contents))
        parts = content.get("parts") or []
        calls = [part["functionCall"] for part in parts if "functionCall" in part]
        if not calls:
            return "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
        contents.append(content)
        contents.append(_answer_calls(user, calls, cards))
    return ""


def _remember(conversation, history, question, reply):
    turns = [
        *history,
        {"role": "user", "parts": [{"text": question}]},
        {"role": "model", "parts": [{"text": reply}]},
    ]
    return turns[-HISTORY_TURNS * 2 :]


def stream_turn(user, conversation, text):
    question = f"[role: {user.role}]\n{text}"
    history = list(conversation.history or [])
    cards = []
    changes = {}
    try:
        reply = _reply(user, [*history, {"role": "user", "parts": [{"text": question}]}], cards)
        if reply:
            changes["history"] = _remember(conversation, history, question, reply)
            yield {"type": "message", "id": "gemini", "text": reply}
        else:
            yield {"type": "error", "code": "assistant_unavailable"}
    except GeminiError as error:
        logger.warning("Gemini request failed with status %s", error.status)
        code = "assistant_rate_limited" if error.status == 429 else "assistant_unavailable"
        yield {"type": "error", "code": code}
    except requests.RequestException:
        logger.warning("Gemini could not be reached")
        yield {"type": "error", "code": "assistant_unavailable"}
    finally:
        ChatConversation.objects.filter(pk=conversation.pk).update(
            busy_until=None, last_used_at=timezone.now(), **changes
        )
    if cards:
        yield {"type": "workers", "ids": cards[:MAX_CARDS]}
    yield {"type": "done"}
