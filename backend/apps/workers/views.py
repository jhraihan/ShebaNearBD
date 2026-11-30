from django.db.models import Exists, OuterRef, Prefetch, Subquery
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.models import Booking
from apps.bookings.serializers import BookingSerializer
from apps.trust.services import recalculate
from common.permissions import IsCustomer, IsWorker, has_role

from . import services
from .filters import StemmedSearchFilter, WorkerFilter
from .models import FavouriteWorker, WorkerProfile, WorkerServiceArea, WorkerSkill
from .serializers import (
    AreaIdsSerializer,
    MyWorkerProfileSerializer,
    PhotoSerializer,
    SkillIdsSerializer,
    SkillPricesSerializer,
    WorkerCardSerializer,
    WorkerPublicSerializer,
)


def with_relations(queryset):
    return queryset.select_related("user").prefetch_related(
        Prefetch(
            "skill_links",
            queryset=WorkerSkill.objects.select_related("skill__category").order_by(
                "skill__category__sort_order", "skill__sort_order"
            ),
        ),
        Prefetch("area_links", queryset=WorkerServiceArea.objects.select_related("area")),
    )


def visible_workers():
    return WorkerProfile.objects.filter(user__is_active=True, user__is_suspended=False)


def favourites_of(user):
    return FavouriteWorker.objects.filter(customer=user, worker=OuterRef("pk"))


def with_favourite_flag(queryset, user):
    if not has_role(user, ("CUSTOMER",)):
        return queryset
    return queryset.annotate(is_favourite=Exists(favourites_of(user)))


class WorkerViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    lookup_value_regex = r"\d+"
    filter_backends = [DjangoFilterBackend, StemmedSearchFilter, OrderingFilter]
    filterset_class = WorkerFilter
    search_fields = [
        "display_name",
        "skills__name_en",
        "skills__name_bn",
        "skills__category__name_en",
        "skills__category__name_bn",
    ]
    ordering_fields = [
        "trust_score",
        "avg_rating",
        "verified_jobs_count",
        "years_experience",
        "created_at",
    ]
    ordering = ["-trust_score", "-verified_jobs_count", "display_name"]

    def get_queryset(self):
        queryset = visible_workers()
        if self.action == "list":
            has_skill = WorkerSkill.objects.filter(worker=OuterRef("pk"))
            has_area = WorkerServiceArea.objects.filter(worker=OuterRef("pk"))
            queryset = queryset.filter(Exists(has_skill), Exists(has_area)).distinct()
        return with_relations(with_favourite_flag(queryset, self.request.user))

    def get_serializer_class(self):
        if self.action in ("list", "favourites"):
            return WorkerCardSerializer
        return WorkerPublicSerializer

    @extend_schema(responses=WorkerCardSerializer(many=True))
    @action(detail=False, permission_classes=[IsCustomer], filter_backends=[])
    def favourites(self, request):
        saved_at = Subquery(favourites_of(request.user).values("created_at")[:1])
        queryset = (
            visible_workers()
            .annotate(saved_at=saved_at, is_favourite=Exists(favourites_of(request.user)))
            .filter(saved_at__isnull=False)
            .order_by("-saved_at")
        )
        page = self.paginate_queryset(with_relations(queryset))
        serializer = WorkerCardSerializer(page, many=True, context={"request": request})
        return self.get_paginated_response(serializer.data)

    @extend_schema(request=None, responses={204: None})
    @action(detail=True, methods=["put", "delete"], permission_classes=[IsCustomer])
    def favourite(self, request, pk=None):
        if request.method == "PUT":
            services.add_favourite(request.user, get_object_or_404(visible_workers(), pk=pk))
        else:
            services.remove_favourite(request.user, get_object_or_404(WorkerProfile, pk=pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


def _my_profile_response(request, profile):
    profile = with_relations(WorkerProfile.objects.filter(pk=profile.pk)).get()
    return Response(MyWorkerProfileSerializer(profile, context={"request": request}).data)


class MyWorkerProfileView(APIView):
    permission_classes = [IsWorker]

    @extend_schema(responses=MyWorkerProfileSerializer)
    def get(self, request):
        return _my_profile_response(request, services.profile_for(request.user))

    @extend_schema(request=MyWorkerProfileSerializer, responses=MyWorkerProfileSerializer)
    def patch(self, request):
        profile = services.profile_for(request.user)
        serializer = MyWorkerProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        recalculate(profile, trigger="profile_updated")
        return _my_profile_response(request, profile)


class MySkillsView(APIView):
    permission_classes = [IsWorker]

    @extend_schema(request=SkillIdsSerializer, responses=MyWorkerProfileSerializer)
    def put(self, request):
        serializer = SkillIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = services.profile_for(request.user)
        services.set_skills(profile, serializer.validated_data["skills"])
        recalculate(profile, trigger="profile_updated")
        return _my_profile_response(request, profile)


class MySkillPricesView(APIView):
    permission_classes = [IsWorker]

    @extend_schema(request=SkillPricesSerializer, responses=MyWorkerProfileSerializer)
    def put(self, request):
        serializer = SkillPricesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = services.profile_for(request.user)
        services.set_skill_prices(profile, serializer.validated_data["prices"])
        return _my_profile_response(request, profile)


class MyAreasView(APIView):
    permission_classes = [IsWorker]

    @extend_schema(request=AreaIdsSerializer, responses=MyWorkerProfileSerializer)
    def put(self, request):
        serializer = AreaIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = services.profile_for(request.user)
        services.set_service_areas(profile, serializer.validated_data["areas"])
        recalculate(profile, trigger="profile_updated")
        return _my_profile_response(request, profile)


class MyPhotoView(APIView):
    permission_classes = [IsWorker]
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(request=PhotoSerializer, responses=MyWorkerProfileSerializer)
    def post(self, request):
        serializer = PhotoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = services.profile_for(request.user)
        services.set_photo(profile, serializer.validated_data["photo"])
        return _my_profile_response(request, profile)

    @extend_schema(responses={204: None})
    def delete(self, request):
        services.remove_photo(services.profile_for(request.user))
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkerDashboardView(APIView):
    permission_classes = [IsWorker]

    @extend_schema(
        responses=inline_serializer(
            "WorkerDashboard",
            fields={
                "profile": MyWorkerProfileSerializer(),
                "pending_requests": BookingSerializer(many=True),
                "today_jobs": BookingSerializer(many=True),
            },
        )
    )
    def get(self, request):
        profile = with_relations(
            WorkerProfile.objects.filter(pk=services.profile_for(request.user).pk)
        ).get()
        bookings = (
            Booking.objects.filter(worker=profile)
            .select_related(
                "customer",
                "worker__user",
                "review",
                "service_request__category",
                "service_request__area",
            )
            .prefetch_related("service_request__skills", "service_request__photos")
        )
        pending = bookings.filter(status=Booking.Status.PENDING)
        in_hand = [s for s in Booking.ACTIVE_STATUSES if s != Booking.Status.PENDING]
        today = bookings.filter(
            status__in=in_hand, service_request__preferred_date__lte=timezone.localdate()
        )
        context = {"request": request}
        return Response(
            {
                "profile": MyWorkerProfileSerializer(profile, context=context).data,
                "pending_requests": BookingSerializer(pending, many=True, context=context).data,
                "today_jobs": BookingSerializer(today, many=True, context=context).data,
            }
        )
