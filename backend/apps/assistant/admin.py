from django.contrib import admin

from .models import AssistantUsage, ChatConversation


@admin.register(AssistantUsage)
class AssistantUsageAdmin(admin.ModelAdmin):
    list_display = ["day", "user", "messages"]
    list_filter = ["day"]
    search_fields = ["user__phone"]
    date_hierarchy = "day"


@admin.register(ChatConversation)
class ChatConversationAdmin(admin.ModelAdmin):
    list_display = ["created_at", "user", "last_used_at", "is_closed"]
    list_filter = ["is_closed"]
    search_fields = ["user__phone", "session_id"]
    readonly_fields = ["user", "session_id", "created_at", "last_used_at", "busy_until"]
