from decimal import Decimal
from django.contrib.auth.password_validation import validate_password as django_validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import models
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from core.models import Campaign, Donation
from core.serializers import CampaignSerializer
from .models import CustomUser, UserProfile


class CustomUserSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(read_only=True)
    is_staff = serializers.BooleanField(read_only=True)
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = CustomUser
        fields = ['id', 'email', 'name', 'phone_number', 'is_staff', 'password']

    def validate_phone_number(self, value):
        return value or None

    def validate_password(self, value):
        try:
            django_validate_password(value, user=self.instance)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        user = CustomUser(
            email=validated_data['email'],
            name=validated_data['name'],
            phone_number=validated_data.get('phone_number') or None,
        )
        user.set_password(validated_data['password'])
        user.is_active = False
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class UserProfileUserUpdateSerializer(serializers.ModelSerializer):
    """Restricted nested user serializer for profile updates (no password/email takeover)."""

    id = serializers.IntegerField(read_only=True)
    email = serializers.EmailField(read_only=True)
    is_staff = serializers.BooleanField(read_only=True)

    class Meta:
        model = CustomUser
        fields = ['id', 'email', 'name', 'phone_number', 'is_staff']

    def validate_phone_number(self, value):
        return value or None


class UserProfileSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(read_only=True)
    user = UserProfileUserUpdateSerializer(required=False)
    name = serializers.CharField(write_only=True, required=False, allow_blank=False)
    phone_number = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True)
    donated_campaigns = serializers.SerializerMethodField()
    created_campaigns = serializers.SerializerMethodField()
    total_donations = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "user",
            "name",
            "phone_number",
            "bio",
            "location",
            "date_of_birth",
            "picture",
            "total_donations",
            "donated_campaigns",
            "created_campaigns",
        ]

    @extend_schema_field(serializers.DecimalField(max_digits=12, decimal_places=2))
    def get_total_donations(self, obj) -> Decimal:
        if hasattr(obj, 'annotated_total_donations') and obj.annotated_total_donations is not None:
            return obj.annotated_total_donations
        return Donation.objects.filter(user=obj.user).aggregate(total=models.Sum('amount'))['total'] or Decimal('0.00')

    @extend_schema_field(CampaignSerializer(many=True))
    def get_donated_campaigns(self, obj):
        campaigns = (
            obj.get_donated_campaigns()
            .select_related('owner', 'category')
            .prefetch_related('tags', 'images')
            .annotate(avg_rating=models.Avg('ratings__value'))
        )
        return CampaignSerializer(campaigns, many=True, context=self.context).data

    @extend_schema_field(CampaignSerializer(many=True))
    def get_created_campaigns(self, obj):
        request = self.context.get('request')
        qs = Campaign.objects.filter(owner=obj.user)
        if not (request and request.user.is_authenticated and (request.user == obj.user or request.user.is_staff)):
            qs = qs.filter(is_published=True)
        qs = (
            qs.select_related('owner', 'category')
            .prefetch_related('tags', 'images')
            .annotate(avg_rating=models.Avg('ratings__value'))
        )
        return CampaignSerializer(qs, many=True, context=self.context).data

    def update(self, instance, validated_data):
        user_data = dict(validated_data.pop('user', None) or {})
        if 'name' in validated_data:
            user_data['name'] = validated_data.pop('name')
        if 'phone_number' in validated_data:
            user_data['phone_number'] = validated_data.pop('phone_number')

        if user_data:
            user_serializer = UserProfileUserUpdateSerializer(
                instance.user, data=user_data, partial=True
            )
            user_serializer.is_valid(raise_exception=True)
            user_serializer.save()

        return super().update(instance, validated_data)
