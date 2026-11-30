import json

from django.conf import settings
from django.http import StreamingHttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.workers.models import WorkerProfile
from apps.workers.serializers import WorkerCardSerializer
from apps.workers.views import with_relations

from . import demo, gemini, services


class MessageSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=1000, trim_whitespace=True)


StatusResponse = inline_serializer(
    "AssistantStatus",
    {
        "enabled": serializers.BooleanField(),
        "mode": serializers.ChoiceField(choices=["ai", "demo", "off"]),
        "remaining_today": serializers.IntegerField(),
        "daily_limit": serializers.IntegerField(),
    },
)


class AssistantStatusView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=StatusResponse)
    def get(self, request):
        return Response(
            {
                "enabled": services.assistant_mode() != "off",
                "mode": services.assistant_mode(),
                "remaining_today": services.remaining_today(request.user),
                "daily_limit": settings.ASSISTANT_DAILY_LIMIT,
            }
        )


def _cards(request, ids):
    workers = {w.pk: w for w in with_relations(WorkerProfile.objects.filter(pk__in=ids))}
    context = {"request": request}
    return [WorkerCardSerializer(workers[i], context=context).data for i in ids if i in workers]


def _lines(request, events):
    for event in events:
        if event["type"] == "workers":
            event = {"type": "workers", "workers": _cards(request, event["ids"])}
        yield json.dumps(event, ensure_ascii=False) + "\n"


class AssistantMessageView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=MessageSerializer,
        responses={(200, "application/x-ndjson"): OpenApiTypes.STR},
    )
    def post(self, request):
        serializer = MessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        text = serializer.validated_data["text"]
        if services.assistant_mode() == "demo":
            services.start_demo_turn(request.user)
            events = demo.stream_reply(request.user, text)
        else:
            conversation = services.start_turn(request.user)
            run = gemini.stream_turn if services.uses_gemini() else services.stream_turn
            events = run(request.user, conversation, text)
        response = StreamingHttpResponse(
            _lines(request, events), content_type="application/x-ndjson; charset=utf-8"
        )
        response["Cache-Control"] = "no-store"
        response["X-Accel-Buffering"] = "no"
        return response


class AssistantResetView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        services.start_over(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
