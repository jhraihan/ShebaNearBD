from datetime import datetime, time, timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.bookings.models import Booking
from apps.bookings.services import send_reminders
from apps.notifications.models import Notification

N = Notification.Type


def local(day, hour, minute=0):
    return timezone.make_aware(datetime.combine(day, time(hour, minute)))


@pytest.fixture
def accepted(booking, worker_api, act):
    assert act(worker_api, booking["id"], "accept").status_code == 200
    Notification.objects.all().delete()
    return Booking.objects.get(pk=booking["id"])


def set_job(booking, day, slot="MORNING"):
    request = booking.service_request
    request.preferred_date = day
    request.preferred_slot = slot
    request.save()


def reminders(notification_type):
    return Notification.objects.filter(type=notification_type)


def test_day_before_reminder_goes_to_both_people_once(accepted, customer, worker):
    tomorrow = timezone.localdate() + timedelta(days=1)
    set_job(accepted, tomorrow)
    evening = local(timezone.localdate(), 19)

    assert send_reminders(evening) == 1
    assert send_reminders(evening + timedelta(minutes=15)) == 0

    sent = reminders(N.REMINDER_DAY_BEFORE)
    assert {n.recipient_id for n in sent} == {customer.id, worker.user_id}
    to_customer = sent.get(recipient=customer)
    assert to_customer.data["name"] == "Rahim Uddin"
    assert to_customer.data["slot"]["name_en"] == "Morning (8am–12pm)"
    assert sent.get(recipient=worker.user).data["name"] == "Nusrat"


def test_day_before_reminder_waits_for_the_evening(accepted):
    set_job(accepted, timezone.localdate() + timedelta(days=1))

    assert send_reminders(local(timezone.localdate(), 15)) == 0
    assert not reminders(N.REMINDER_DAY_BEFORE).exists()


def test_soon_reminder_in_the_hour_before_the_slot(accepted):
    today = timezone.localdate()
    set_job(accepted, today, "AFTERNOON")

    assert send_reminders(local(today, 10, 45)) == 0
    assert send_reminders(local(today, 11, 15)) == 1
    assert send_reminders(local(today, 11, 30)) == 0
    assert reminders(N.REMINDER_SOON).count() == 2


def test_no_soon_reminder_once_the_slot_has_started(accepted):
    today = timezone.localdate()
    set_job(accepted, today, "MORNING")

    assert send_reminders(local(today, 8, 10)) == 0


@pytest.mark.parametrize("status", ["PENDING", "ON_THE_WAY", "CANCELLED"])
def test_only_accepted_jobs_get_reminders(accepted, status):
    today = timezone.localdate()
    set_job(accepted, today, "EVENING")
    Booking.objects.filter(pk=accepted.pk).update(status=status)

    assert send_reminders(local(today, 16, 30)) == 0


def test_timeouts_job_also_sends_reminders(accepted, settings):
    set_job(accepted, timezone.localdate() + timedelta(days=1))
    settings.REMINDER_DAY_BEFORE_HOUR = 0

    call_command("process_booking_timeouts")

    assert reminders(N.REMINDER_DAY_BEFORE).count() == 2
