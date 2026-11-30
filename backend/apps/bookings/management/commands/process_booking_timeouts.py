from django.core.management.base import BaseCommand

from apps.bookings.services import process_timeouts


class Command(BaseCommand):
    help = "Expire unanswered requests, auto-close unconfirmed jobs, send job reminders."

    def handle(self, *args, **options):
        counts = process_timeouts()
        self.stdout.write(
            f"Expired {counts['expired']} booking(s), auto-closed {counts['auto_closed']}, "
            f"sent {counts['reminders']} reminder(s)."
        )
