from django.contrib import admin

from .models import Notification, PushSubscription


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["created_at", "recipient", "type", "title", "is_read"]
    list_filter = ["type", "is_read"]
    search_fields = ["recipient__phone", "title"]
    readonly_fields = ["recipient", "type", "title", "body", "data", "created_at"]


@admin.register(PushSubscription)
class PushSubscriptionAdmin(admin.ModelAdmin):
    list_display = ["created_at", "user", "user_agent"]
    search_fields = ["user__phone"]
    readonly_fields = ["user", "endpoint", "p256dh", "auth", "user_agent", "created_at"]
