from django.urls import path

from . import views

app_name = "assistant"

urlpatterns = [
    path("assistant/status/", views.AssistantStatusView.as_view(), name="status"),
    path("assistant/messages/", views.AssistantMessageView.as_view(), name="messages"),
    path("assistant/reset/", views.AssistantResetView.as_view(), name="reset"),
]
