from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

app_name = "notifications"

router = SimpleRouter()
router.register("notifications", views.NotificationViewSet, basename="notification")

urlpatterns = [
    path("push/config/", views.PushConfigView.as_view(), name="push-config"),
    path("push/subscriptions/", views.PushSubscriptionView.as_view(), name="push-subscriptions"),
    *router.urls,
]
