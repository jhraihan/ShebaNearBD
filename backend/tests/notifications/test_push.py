import base64
import json
from io import StringIO

import pytest
import requests
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from django.core.management import call_command

from apps.notifications.models import Notification, PushSubscription
from apps.notifications.push import notification_url
from apps.notifications.services import notify

N = Notification.Type
URL = "/api/v1/push/subscriptions/"
ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc123"


def b64(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def browser_keys():
    key = ec.generate_private_key(ec.SECP256R1())
    public = key.public_key().public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
    )
    return {"p256dh": b64(public), "auth": b64(b"0123456789abcdef")}


class FakeResponse:
    def __init__(self, status_code):
        self.status_code = status_code
        self.text = ""
        self.headers = {}
        self.reason = "Gone"


@pytest.fixture
def vapid(settings):
    out = StringIO()
    call_command("generate_vapid_keys", stdout=out)
    for line in out.getvalue().splitlines():
        name, value = line.split("=", 1)
        setattr(settings, name, value)
    return settings


class Calls(list):
    status = None


@pytest.fixture
def sent(monkeypatch):
    calls = Calls()
    status = {"code": 201}

    def fake_post(url, data=None, headers=None, timeout=None, **kwargs):
        calls.append({"url": url, "headers": headers, "data": data})
        return FakeResponse(status["code"])

    monkeypatch.setattr(requests, "post", fake_post)
    calls.status = status
    return calls


def subscribe(client, endpoint=ENDPOINT):
    return client.post(URL, {"endpoint": endpoint, "keys": browser_keys()}, format="json")


def test_config_tells_the_browser_whether_push_is_on(customer_api, vapid):
    body = customer_api.get("/api/v1/push/config/").json()

    assert body["enabled"] is True
    assert body["public_key"] == vapid.VAPID_PUBLIC_KEY


def test_push_is_off_without_keys(customer_api, settings):
    settings.VAPID_PUBLIC_KEY = ""

    assert customer_api.get("/api/v1/push/config/").json()["enabled"] is False


def test_subscribe_and_unsubscribe(customer_api, customer):
    assert subscribe(customer_api).status_code == 204
    assert subscribe(customer_api).status_code == 204
    assert PushSubscription.objects.filter(user=customer).count() == 1

    response = customer_api.delete(URL, {"endpoint": ENDPOINT}, format="json")

    assert response.status_code == 204
    assert not PushSubscription.objects.exists()


def test_same_device_moves_to_the_new_account(customer_api, worker_api, worker):
    subscribe(customer_api)
    subscribe(worker_api)

    assert PushSubscription.objects.get().user == worker.user


@pytest.mark.parametrize(
    "endpoint",
    [
        "https://evil.example.com/push",
        "http://fcm.googleapis.com/fcm/send/abc",
        "https://fcm.googleapis.com.evil.com/x",
        "https://169.254.169.254/latest",
    ],
)
def test_only_real_push_services_are_accepted(customer_api, endpoint):
    response = subscribe(customer_api, endpoint)

    assert response.status_code == 400
    assert "endpoint" in response.json()["errors"]


def test_subscribing_needs_login(api_client):
    assert subscribe(api_client).status_code == 401


def test_new_notification_is_pushed_encrypted(
    customer_api, customer, vapid, sent, django_capture_on_commit_callbacks
):
    subscribe(customer_api)

    with django_capture_on_commit_callbacks(execute=True):
        notify(customer, N.BOOKING_ACCEPTED, {"booking_id": 9, "name": "Rahim"})

    assert len(sent) == 1
    assert sent[0]["url"] == ENDPOINT
    assert sent[0]["headers"]["content-encoding"] == "aes128gcm"
    assert sent[0]["headers"]["authorization"].startswith("vapid t=")
    assert b"Rahim" not in sent[0]["data"]


def test_expired_subscriptions_are_removed(
    customer_api, customer, vapid, sent, django_capture_on_commit_callbacks
):
    subscribe(customer_api)
    sent.status["code"] = 410

    with django_capture_on_commit_callbacks(execute=True):
        notify(customer, N.BOOKING_ACCEPTED, {"booking_id": 9})

    assert not PushSubscription.objects.exists()


def test_nothing_is_sent_when_push_is_off(
    customer_api, customer, sent, django_capture_on_commit_callbacks
):
    subscribe(customer_api)

    with django_capture_on_commit_callbacks(execute=True):
        notify(customer, N.BOOKING_ACCEPTED, {"booking_id": 9})

    assert sent == []


@pytest.mark.parametrize(
    ("role_fixture", "kind", "expected"),
    [
        ("customer", N.BOOKING_ACCEPTED, "/customer/bookings/9"),
        ("worker_user", N.NEW_JOB, "/worker/requests/9"),
        ("worker_user", N.REMINDER_SOON, "/worker/jobs/9"),
        ("worker_user", N.REVIEW_RECEIVED, "/worker/reviews"),
    ],
)
def test_push_opens_the_right_screen(request, role_fixture, kind, expected):
    recipient = request.getfixturevalue(role_fixture)
    notification = Notification(recipient=recipient, type=kind, data={"booking_id": 9})

    assert notification_url(notification) == expected


@pytest.fixture
def worker_user(worker):
    return worker.user


def test_payload_uses_the_rendered_text(customer, settings):
    from apps.notifications.push import payload

    notification = Notification(
        pk=5, recipient=customer, type=N.BOOKING_ACCEPTED, title="Hi", body="There", data={}
    )

    assert json.loads(payload(notification)) == {
        "id": 5,
        "type": "BOOKING_ACCEPTED",
        "title": "Hi",
        "body": "There",
        "url": "/customer",
    }
