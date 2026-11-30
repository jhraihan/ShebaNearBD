from django.conf import settings
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import push, services
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "type", "title", "body", "data", "is_read", "created_at"]


CountResponse = inline_serializer("UnreadCount", {"count": serializers.IntegerField()})
MarkedResponse = inline_serializer("MarkedRead", {"updated": serializers.IntegerField()})


@extend_schema(
    parameters=[
        OpenApiParameter("unread", OpenApiTypes.BOOL),
        OpenApiParameter("type", OpenApiTypes.STR, enum=Notification.Type.values),
    ]
)
class NotificationViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer
    queryset = Notification.objects.none()
    filter_backends = []

    def get_queryset(self):
        queryset = Notification.objects.filter(recipient=self.request.user)
        params = self.request.query_params
        if params.get("unread") == "true":
            queryset = queryset.filter(is_read=False)
        if params.get("type") in Notification.Type.values:
            queryset = queryset.filter(type=params["type"])
        return queryset

    @extend_schema(responses=CountResponse)
    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        return Response({"count": services.unread_count(request.user)})

    @extend_schema(request=None, responses=MarkedResponse)
    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        return Response({"updated": services.mark_read(request.user, int(pk))})

    @extend_schema(request=None, responses=MarkedResponse)
    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        return Response({"updated": services.mark_read(request.user)})


class PushKeysSerializer(serializers.Serializer):
    p256dh = serializers.CharField(max_length=200)
    auth = serializers.CharField(max_length=100)


class PushSubscriptionSerializer(serializers.Serializer):
    endpoint = serializers.URLField(max_length=2000)
    keys = PushKeysSerializer(required=False)

    def validate_endpoint(self, endpoint):
        if not push.is_push_endpoint(endpoint):
            raise serializers.ValidationError("This push service is not supported.")
        return endpoint


PushConfig = inline_serializer(
    "PushConfig",
    {"enabled": serializers.BooleanField(), "public_key": serializers.CharField()},
)


class PushConfigView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=PushConfig)
    def get(self, request):
        return Response({"enabled": push.push_enabled(), "public_key": settings.VAPID_PUBLIC_KEY})


class PushSubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def _validated(self, request, keys_required):
        serializer = PushSubscriptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        if keys_required and "keys" not in data:
            raise serializers.ValidationError({"keys": ["This field is required."]})
        return data

    @extend_schema(request=PushSubscriptionSerializer, responses={204: None})
    def post(self, request):
        data = self._validated(request, keys_required=True)
        push.save_subscription(
            request.user,
            data["endpoint"],
            data["keys"]["p256dh"],
            data["keys"]["auth"],
            request.headers.get("User-Agent", ""),
        )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(request=PushSubscriptionSerializer, responses={204: None})
    def delete(self, request):
        data = self._validated(request, keys_required=False)
        push.remove_subscription(request.user, data["endpoint"])
        return Response(status=status.HTTP_204_NO_CONTENT)
