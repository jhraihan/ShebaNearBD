from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.catalog.models import Area

from .credentials import validate_credential
from .models import CustomerProfile, User
from .phone import normalize_bd_phone
from .services import customer_stats


def _credential_errors(role, credential, *, phone="", user=None):
    try:
        validate_credential(role, credential, phone=phone, user=user)
    except DjangoValidationError as error:
        return list(error.messages)
    return []


class PhoneField(serializers.CharField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        try:
            return normalize_bd_phone(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages[0], code="invalid_phone") from error


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "phone",
            "email",
            "full_name",
            "role",
            "preferred_language",
            "must_change_credential",
            "date_joined",
        ]
        read_only_fields = fields


class MeUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["full_name", "email", "preferred_language"]

    def validate_email(self, value):
        return value or None


class RegisterSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=[User.Role.CUSTOMER, User.Role.WORKER])
    full_name = serializers.CharField(max_length=150)
    phone = PhoneField(max_length=20)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    email = serializers.EmailField(required=False, allow_blank=True)
    preferred_language = serializers.ChoiceField(choices=User.Language.choices, required=False)

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError(
                "An account with this phone number already exists.", code="phone_taken"
            )
        return value

    def validate_email(self, value):
        if value and User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists.", code="email_taken"
            )
        return value or None

    def validate(self, attrs):
        draft = User(phone=attrs["phone"], full_name=attrs["full_name"], email=attrs.get("email"))
        errors = _credential_errors(
            attrs["role"], attrs["password"], phone=attrs["phone"], user=draft
        )
        if errors:
            raise serializers.ValidationError({"password": errors})
        return attrs


class LoginSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class ChangeCredentialSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if attrs["new_password"] == attrs["current_password"]:
            raise serializers.ValidationError(
                {"new_password": ["Choose a PIN/password different from the current one."]}
            )
        errors = _credential_errors(user.role, attrs["new_password"], phone=user.phone, user=user)
        if errors:
            raise serializers.ValidationError({"new_password": errors})
        return attrs


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class TokenPairSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()


class AuthResponseSerializer(TokenPairSerializer):
    user = UserSerializer()


class AreaBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = Area
        fields = ["id", "slug", "name_en", "name_bn"]


class CustomerProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    member_since = serializers.DateTimeField(source="user.date_joined", read_only=True)
    photo = serializers.ImageField(read_only=True)
    default_area = serializers.PrimaryKeyRelatedField(
        queryset=Area.objects.filter(is_active=True), allow_null=True, required=False
    )
    default_area_detail = AreaBriefSerializer(source="default_area", read_only=True)
    stats = serializers.SerializerMethodField()

    class Meta:
        model = CustomerProfile
        fields = [
            "full_name",
            "phone",
            "email",
            "member_since",
            "photo",
            "default_area",
            "default_area_detail",
            "stats",
        ]

    def get_stats(self, profile) -> dict:
        return customer_stats(profile.user)


class CustomerPhotoSerializer(serializers.Serializer):
    photo = serializers.ImageField()
