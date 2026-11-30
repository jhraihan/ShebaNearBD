from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


class ChatConversation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assistant_conversations"
    )
    session_id = models.CharField(max_length=100)
    is_closed = models.BooleanField(default=False)
    busy_until = models.DateTimeField(blank=True, null=True)
    history = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_used_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Assistant chat {self.pk} for {self.user_id}"

    def is_stale(self, now=None):
        idle = timedelta(hours=settings.ASSISTANT_IDLE_HOURS)
        return self.is_closed or (now or timezone.now()) - self.last_used_at > idle


class AssistantUsage(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assistant_usage"
    )
    day = models.DateField()
    messages = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-day"]
        constraints = [
            models.UniqueConstraint(fields=["user", "day"], name="unique_assistant_usage_day")
        ]

    def __str__(self):
        return f"{self.user_id} on {self.day}: {self.messages}"
