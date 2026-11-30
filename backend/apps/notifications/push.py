import json
import logging
import threading
from urllib.parse import urlsplit

from django.conf import settings
from django.db import connection
from pywebpush import WebPushException, webpush
from requests import RequestException

from .models import Notification, PushSubscription

logger = logging.getLogger(__name__)
N = Notification.Type
GONE = (404, 410)


def push_enabled():
    return bool(settings.VAPID_PUBLIC_KEY and settings.VAPID_PRIVATE_KEY)


def is_push_endpoint(endpoint):
    parts = urlsplit(endpoint)
    host = (parts.hostname or "").lower()
    allowed = any(host == h or host.endswith(f".{h}") for h in settings.PUSH_ENDPOINT_HOSTS)
    return parts.scheme == "https" and allowed


def save_subscription(user, endpoint, p256dh, auth, user_agent=""):
    subscription, _ = PushSubscription.objects.update_or_create(
        endpoint=endpoint,
        defaults={"user": user, "p256dh": p256dh, "auth": auth, "user_agent": user_agent[:300]},
    )
    return subscription


def remove_subscription(user, endpoint):
    PushSubscription.objects.filter(user=user, endpoint=endpoint).delete()


def notification_url(notification):
    role = notification.recipient.role
    kind = notification.type
    booking_id = notification.data.get("booking_id")
    if role == "ADMIN":
        return "/admin/reports" if kind == N.BOOKING_DISPUTED else "/admin"
    if role == "WORKER":
        if kind == N.NEW_JOB and booking_id:
            return f"/worker/requests/{booking_id}"
        if kind == N.REVIEW_RECEIVED:
            return "/worker/reviews"
        if kind.startswith("VERIFICATION_"):
            return "/worker/verification"
        return f"/worker/jobs/{booking_id}" if booking_id else "/worker"
    return f"/customer/bookings/{booking_id}" if booking_id else "/customer"


def payload(notification):
    return json.dumps(
        {
            "id": notification.pk,
            "type": notification.type,
            "title": notification.title,
            "body": notification.body,
            "url": notification_url(notification),
        }
    )


def _deliver(subscriptions, data):
    for subscription in subscriptions:
        try:
            webpush(
                subscription_info={
                    "endpoint": subscription.endpoint,
                    "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth},
                },
                data=data,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": settings.VAPID_SUBJECT},
                ttl=settings.PUSH_TTL_SECONDS,
                timeout=10,
            )
        except WebPushException as error:
            status = getattr(error.response, "status_code", None)
            if status in GONE:
                PushSubscription.objects.filter(pk=subscription.pk).delete()
            else:
                logger.warning("Web push failed with status %s", status)
        except RequestException:
            logger.warning("Web push could not reach the push service")


def _in_background(subscriptions, data):
    try:
        _deliver(subscriptions, data)
    finally:
        connection.close()


def send_push(notification):
    if not push_enabled():
        return
    subscriptions = list(PushSubscription.objects.filter(user_id=notification.recipient_id))
    if not subscriptions:
        return
    data = payload(notification)
    if settings.PUSH_IN_BACKGROUND:
        threading.Thread(target=_in_background, args=(subscriptions, data), daemon=True).start()
    else:
        _deliver(subscriptions, data)
