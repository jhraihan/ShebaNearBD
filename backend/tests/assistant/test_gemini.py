import json
from copy import deepcopy

import pytest
import requests

from apps.assistant import gemini
from apps.assistant.models import ChatConversation

URL = "/api/v1/assistant/messages/"


class FakeResponse:
    def __init__(self, status_code, body=None):
        self.status_code = status_code
        self.body = body or {}

    def json(self):
        return self.body


def model_says(*parts):
    return FakeResponse(200, {"candidates": [{"content": {"role": "model", "parts": list(parts)}}]})


@pytest.fixture
def gemini_on(settings):
    settings.ASSISTANT_ENABLED = True
    settings.ASSISTANT_PROVIDER = "gemini"
    settings.GEMINI_API_KEY = "test-key"
    settings.GEMINI_MODEL = "gemini-test"
    return settings


def ask(client, text):
    response = client.post(URL, {"text": text}, format="json")
    assert response.status_code == 200, response.content
    return [json.loads(line) for line in b"".join(response.streaming_content).splitlines()]


def test_status_reports_ai_mode(customer_api, gemini_on):
    assert customer_api.get("/api/v1/assistant/status/").json()["mode"] == "ai"


def test_tool_call_round_trip(customer_api, gemini_on, monkeypatch, make_worker):
    rahim = make_worker("01811111111", "Rahim Uddin", trust_score=80)
    sent = []
    call = {
        "functionCall": {
            "name": "search_workers",
            "args": {"category": "ac-repair", "area": "mirpur"},
            "id": "c1",
        },
        "thoughtSignature": "sig",
    }
    replies = [model_says(call), model_says({"text": "Rahim Uddin can help."})]

    def fake_post(url, headers=None, json=None, timeout=None):
        sent.append({"url": url, "headers": headers, "body": deepcopy(json)})
        return replies.pop(0)

    monkeypatch.setattr(gemini.requests, "post", fake_post)

    lines = ask(customer_api, "AC broken in Mirpur")

    assert sent[0]["url"].endswith("/models/gemini-test:generateContent")
    assert sent[0]["headers"] == {"x-goog-api-key": "test-key"}
    first = sent[0]["body"]
    assert first["contents"][-1]["parts"][0]["text"] == "[role: CUSTOMER]\nAC broken in Mirpur"
    names = {d["name"] for d in first["tools"][0]["functionDeclarations"]}
    assert "search_workers" in names
    second = sent[1]["body"]["contents"]
    assert second[-2]["parts"][0] == call
    answer = second[-1]["parts"][0]["functionResponse"]
    assert answer["id"] == "c1"
    assert answer["response"]["output"]["workers"][0]["id"] == rahim.id
    assert lines[0] == {"type": "message", "id": "gemini", "text": "Rahim Uddin can help."}
    assert lines[1]["workers"][0]["display_name"] == "Rahim Uddin"


def test_history_carries_over_between_messages(customer_api, gemini_on, monkeypatch):
    sent = []
    replies = [model_says({"text": "Which area?"}), model_says({"text": "Searching Mirpur."})]

    def fake_post(url, headers=None, json=None, timeout=None):
        sent.append(deepcopy(json))
        return replies.pop(0)

    monkeypatch.setattr(gemini.requests, "post", fake_post)

    ask(customer_api, "My AC is broken")
    ask(customer_api, "Mirpur")

    texts = [content["parts"][0]["text"] for content in sent[1]["contents"]]
    assert texts == [
        "[role: CUSTOMER]\nMy AC is broken",
        "Which area?",
        "[role: CUSTOMER]\nMirpur",
    ]
    assert len(ChatConversation.objects.get().history) == 4


@pytest.mark.parametrize(
    ("failure", "code"),
    [
        (FakeResponse(429), "assistant_rate_limited"),
        (FakeResponse(400), "assistant_unavailable"),
        (requests.ConnectionError(), "assistant_unavailable"),
    ],
)
def test_failures_become_friendly_errors(customer_api, gemini_on, monkeypatch, failure, code):
    def fake_post(url, headers=None, json=None, timeout=None):
        if isinstance(failure, Exception):
            raise failure
        return failure

    monkeypatch.setattr(gemini.requests, "post", fake_post)

    lines = ask(customer_api, "hello")

    assert lines == [{"type": "error", "code": code}, {"type": "done"}]
    assert ChatConversation.objects.get().busy_until is None


def test_no_argument_tools_have_no_schema():
    declaration = next(d for d in gemini.DECLARATIONS if d["name"] == "list_services_and_areas")

    assert "parametersJsonSchema" not in declaration
