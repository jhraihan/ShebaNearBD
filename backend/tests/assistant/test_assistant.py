import json
from types import SimpleNamespace

import anthropic
import httpx2
import pytest

from apps.assistant import services
from apps.assistant.models import AssistantUsage, ChatConversation
from apps.assistant.tools import TOOL_DEFINITIONS

URL = "/api/v1/assistant/messages/"


def event(kind, **fields):
    return SimpleNamespace(type=kind, **fields)


def text_block(text):
    return SimpleNamespace(type="text", text=text)


def idle(reason):
    return event("session.status_idle", stop_reason=SimpleNamespace(type=reason))


class FakeStream:
    def __init__(self, events):
        self.events = events

    def __enter__(self):
        return iter(self.events)

    def __exit__(self, *exc):
        return False


class FakeClient:
    def __init__(self, script, fail_with=None):
        self.script = list(script)
        self.fail_with = fail_with
        self.sent = []
        self.created = []
        self.beta = SimpleNamespace(
            sessions=SimpleNamespace(
                create=self._create,
                events=SimpleNamespace(stream=self._stream, send=self._send),
            )
        )

    def _create(self, **kwargs):
        self.created.append(kwargs)
        return SimpleNamespace(id=f"sesn_{len(self.created)}")

    def _stream(self, **kwargs):
        if self.fail_with:
            raise self.fail_with
        return FakeStream(self.script.pop(0))

    def _send(self, session_id, events):
        self.sent.append((session_id, events))


@pytest.fixture
def enabled(settings):
    settings.ASSISTANT_ENABLED = True
    settings.ASSISTANT_PROVIDER = "claude"
    settings.ANTHROPIC_API_KEY = "test-key"
    settings.ASSISTANT_AGENT_ID = "agent_1"
    settings.ASSISTANT_ENVIRONMENT_ID = "env_1"
    settings.ASSISTANT_DAILY_LIMIT = 3
    return settings


@pytest.fixture
def fake(monkeypatch):
    def install(script, fail_with=None):
        client = FakeClient(script, fail_with)
        monkeypatch.setattr(services, "_client", client)
        return client

    return install


def ask(client, text="AC is not cooling in Mirpur"):
    response = client.post(URL, {"text": text}, format="json")
    if response.status_code != 200:
        return response, []
    lines = b"".join(response.streaming_content).decode().splitlines()
    return response, [json.loads(line) for line in lines]


def simple_turn(reply="Hello"):
    return [
        event("event_delta", event_id="m1", delta=SimpleNamespace(content=text_block(reply[:2]))),
        event("agent.message", id="m1", content=[text_block(reply)]),
        idle("end_turn"),
    ]


def test_assistant_can_be_switched_off(customer_api, settings):
    settings.ASSISTANT_DEMO = False
    status = customer_api.get("/api/v1/assistant/status/").json()

    assert status["enabled"] is False
    assert status["mode"] == "off"
    assert ask(customer_api)[0].status_code == 503


def test_streams_text_and_counts_the_message(customer_api, customer, enabled, fake):
    client = fake([simple_turn("Hello there")])

    response, lines = ask(customer_api)

    assert response["Content-Type"].startswith("application/x-ndjson")
    assert lines[0] == {"type": "delta", "id": "m1", "text": "He"}
    assert lines[1] == {"type": "message", "id": "m1", "text": "Hello there"}
    assert lines[-1] == {"type": "done"}
    sent_text = client.sent[0][1][0]["content"][0]["text"]
    assert sent_text == "[role: CUSTOMER]\nAC is not cooling in Mirpur"
    assert client.created[0]["budget"]["max_list_cost"] == {"amount": "100", "currency": "USD"}
    assert AssistantUsage.objects.get(user=customer).messages == 1
    assert customer_api.get("/api/v1/assistant/status/").json()["remaining_today"] == 2


def test_tool_calls_are_answered_and_workers_become_cards(customer_api, enabled, fake, make_worker):
    rahim = make_worker("01811111111", "Rahim Uddin", trust_score=80)
    use = event(
        "agent.custom_tool_use",
        id="tool_1",
        name="search_workers",
        input={"category": "ac-repair", "area": "mirpur"},
    )
    client = fake(
        [
            [
                use,
                idle("requires_action"),
                event("agent.message", id="m2", content=[text_block("Try Rahim.")]),
                idle("end_turn"),
            ]
        ]
    )

    _, lines = ask(customer_api)

    result_event = client.sent[1][1][0]
    assert result_event["type"] == "user.custom_tool_result"
    assert result_event["custom_tool_use_id"] == "tool_1"
    found = json.loads(result_event["content"][0]["text"])
    assert [worker["id"] for worker in found["workers"]] == [rahim.id]
    cards = next(line for line in lines if line["type"] == "workers")["workers"]
    assert cards[0]["display_name"] == "Rahim Uddin"


def test_conversation_continues_in_the_same_session(customer_api, enabled, fake):
    client = fake([simple_turn(), simple_turn()])

    ask(customer_api)
    ask(customer_api)

    assert len(client.created) == 1
    assert {session for session, _ in client.sent} == {"sesn_1"}


def test_daily_limit(customer_api, enabled, fake):
    fake([simple_turn() for _ in range(4)])
    for _ in range(3):
        assert ask(customer_api)[0].status_code == 200

    response, _ = ask(customer_api)

    assert response.status_code == 429
    assert response.json()["code"] == "assistant_daily_limit"


def test_one_message_at_a_time(customer_api, customer, enabled, fake):
    fake([simple_turn()])
    ask(customer_api)
    ChatConversation.objects.update(busy_until="2999-01-01T00:00:00Z")

    response, _ = ask(customer_api)

    assert response.status_code == 409
    assert AssistantUsage.objects.get(user=customer).messages == 1


def test_session_budget_closes_the_conversation(customer_api, enabled, fake):
    client = fake([[idle("budget_reached")], simple_turn()])

    _, lines = ask(customer_api)
    ask(customer_api)

    assert {"type": "error", "code": "assistant_session_limit"} in lines
    assert len(client.created) == 2


def test_api_errors_become_a_friendly_error(customer_api, enabled, fake):
    request = httpx2.Request("GET", "https://api.anthropic.com")
    fake([], fail_with=anthropic.APIConnectionError(request=request))

    _, lines = ask(customer_api)

    assert lines == [{"type": "error", "code": "assistant_unavailable"}, {"type": "done"}]
    assert ChatConversation.objects.get().is_closed is True


def test_start_over(customer_api, enabled, fake):
    client = fake([simple_turn(), simple_turn()])
    ask(customer_api)

    assert customer_api.post("/api/v1/assistant/reset/").status_code == 204
    ask(customer_api)

    assert len(client.created) == 2


def test_needs_login(api_client):
    assert api_client.post(URL, {"text": "hi"}, format="json").status_code == 401


def test_rejects_empty_and_long_messages(customer_api, enabled):
    assert customer_api.post(URL, {"text": "   "}, format="json").status_code == 400
    assert customer_api.post(URL, {"text": "x" * 1001}, format="json").status_code == 400


def test_every_tool_has_a_handler():
    names = {tool["name"] for tool in TOOL_DEFINITIONS}

    assert names == {
        "list_services_and_areas",
        "search_workers",
        "get_worker",
        "explain_trust_score",
        "my_bookings",
    }
    assert all(tool["type"] == "custom" for tool in TOOL_DEFINITIONS)
