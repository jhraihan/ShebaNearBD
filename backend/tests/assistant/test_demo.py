import json

import pytest

from apps.assistant.demo import answer
from apps.assistant.models import AssistantUsage

URL = "/api/v1/assistant/messages/"


def ask(client, text):
    response = client.post(URL, {"text": text}, format="json")
    assert response.status_code == 200
    return [json.loads(line) for line in b"".join(response.streaming_content).splitlines()]


@pytest.fixture
def rahim(make_worker):
    return make_worker("01811111111", "Rahim Uddin", trust_score=82)


def test_demo_is_the_default_without_ai(customer_api):
    status = customer_api.get("/api/v1/assistant/status/").json()

    assert status == {"enabled": True, "mode": "demo", "remaining_today": 30, "daily_limit": 30}


def test_finds_workers_from_an_english_question(customer_api, customer, rahim):
    lines = ask(customer_api, "My AC is not cooling, I live in Mirpur")

    assert "Rahim Uddin" in lines[0]["text"]
    assert lines[1]["type"] == "workers"
    assert lines[1]["workers"][0]["id"] == rahim.id
    assert lines[-1] == {"type": "done"}
    assert AssistantUsage.objects.get(user=customer).messages == 1


def test_answers_in_bangla(customer, rahim):
    reply, ids = answer(customer, "আমার এসি ঠান্ডা হচ্ছে না, মিরপুরে থাকি")

    assert "মিরপুর" in reply
    assert ids == [rahim.id]


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("my AC is broken", "Which area"),
        ("I live in Dhanmondi", "What needs fixing in Dhanmondi"),
        ("Is a worker safe to hire?", "trust score"),
        ("hello", "Tell me what needs fixing"),
        ("call me on 01712345678", "don't share phone numbers"),
        ("I need a plumber in Gulshan", "No Plumbing workers in Gulshan"),
    ],
)
def test_simple_answers(customer, text, expected):
    reply, ids = answer(customer, text)

    assert expected in reply
    assert ids == []


def test_short_words_do_not_match_inside_other_words(customer):
    reply, _ = answer(customer, "Can I accept this account?")

    assert "Which area" not in reply


def test_lists_own_active_bookings(customer, booking):
    reply, _ = answer(customer, "Where is my booking?")

    assert "Your active bookings" in reply
    assert "Rahim Uddin" in reply
    assert "waiting for the worker to accept" in reply


def test_worker_gets_job_tips(worker):
    reply, _ = answer(worker.user, "How can I get more jobs?")

    assert "complete your profile" in reply
