from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Avg, Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Campaign, Tag, Category, CampaignImage,
    Donation, Rating, Comment, Report,
)
from .serializers import (
    CampaignSerializer, TagSerializer, CategorySerializer,
    CampaignImageSerializer, DonationSerializer,
    RatingSerializer, CommentSerializer, ReportSerializer,
)


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.user.is_staff:
            return True
        owner = getattr(obj, 'owner', None) or getattr(obj, 'user', None) or getattr(obj, 'reporter', None)
        return owner == request.user


class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


class IsTagCreateOrAdmin(permissions.BasePermission):
    """Allow anyone to read tags, authenticated users to create tags, and only staff to edit/delete."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.method == 'POST':
            return bool(request.user and request.user.is_authenticated)
        return bool(request.user and request.user.is_staff)


class IsCampaignImageOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user.is_staff or obj.campaign.owner == request.user)


def _annotated_published_campaigns():
    return (
        Campaign.objects.filter(is_published=True)
        .select_related('owner', 'category')
        .prefetch_related('tags', 'images')
        .annotate(avg_rating=Avg('ratings__value'))
    )


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'status', 'is_featured', 'owner', 'tags']
    search_fields = ['title', 'description', 'tags__name']
    ordering_fields = ['start_time', 'raised_amount', 'goal_amount', 'end_date']
    ordering = ['-start_time']

    def get_queryset(self):
        return _annotated_published_campaigns().distinct()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_destroy(self, instance):
        if not self.request.user.is_staff and instance.owner != self.request.user:
            raise PermissionDenied("You do not have permission to delete this campaign.")
        instance.is_published = False
        instance.save(update_fields=['is_published'])

    def cancel_project(self, request, campaign_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        if not request.user.is_staff and campaign.owner != request.user:
            raise PermissionDenied("Only the campaign owner can cancel this campaign.")
        if campaign.status != Campaign.active:
            return Response(
                {'error': f'Campaign cannot be cancelled while status is {campaign.status}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not campaign.cancel_project():
            return Response(
                {'error': 'Campaign cannot be cancelled once 25% or more of the goal is raised.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(CampaignSerializer(campaign, context={'request': request}).data)

    def get_donors(self, request, campaign_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        donors = (
            Donation.objects.filter(campaign=campaign)
            .values('user__id', 'user__name')
            .annotate(total_donated=Sum('amount'), donations_count=Count('id'))
            .order_by('-total_donated')
        )
        data = [
            {
                'id': d['user__id'],
                'name': d['user__name'],
                'total_donated': d['total_donated'],
                'donations_count': d['donations_count'],
            }
            for d in donors
        ]
        return Response(data)

    def average_rating(self, request, campaign_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        agg = campaign.ratings.aggregate(avg=Avg('value'), count=Count('id'))
        return Response({
            'campaign_id': campaign.id,
            'average_rating': round(float(agg['avg'] or 0), 2),
            'ratings_count': agg['count'],
        })

    def add_tags(self, request, campaign_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        if not request.user.is_staff and campaign.owner != request.user:
            raise PermissionDenied("Only the campaign owner can modify tags.")
        tag_ids = request.data.get('tag_ids', [])
        if not isinstance(tag_ids, list):
            return Response({'error': 'tag_ids must be a list.'}, status=status.HTTP_400_BAD_REQUEST)
        tags = Tag.objects.filter(id__in=tag_ids)
        campaign.tags.add(*tags)
        return Response(CampaignSerializer(campaign, context={'request': request}).data)

    def remove_tag(self, request, campaign_id=None, tag_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        if not request.user.is_staff and campaign.owner != request.user:
            raise PermissionDenied("Only the campaign owner can modify tags.")
        tag = get_object_or_404(Tag, id=tag_id)
        campaign.tags.remove(tag)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def get_image(self, request, campaign_id=None, image_id=None):
        image = get_object_or_404(CampaignImage, id=image_id, campaign_id=campaign_id)
        return Response(CampaignImageSerializer(image, context={'request': request}).data)

    def update_image(self, request, campaign_id=None, image_id=None):
        image = get_object_or_404(CampaignImage, id=image_id, campaign_id=campaign_id)
        if not request.user.is_staff and image.campaign.owner != request.user:
            raise PermissionDenied("Only the campaign owner can update campaign images.")
        serializer = CampaignImageSerializer(image, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def remove_image(self, request, campaign_id=None, image_id=None):
        image = get_object_or_404(CampaignImage, id=image_id, campaign_id=campaign_id)
        if not request.user.is_staff and image.campaign.owner != request.user:
            raise PermissionDenied("Only the campaign owner can delete campaign images.")
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TagViewSet(viewsets.ModelViewSet):
    queryset = Tag.objects.all().order_by('name')
    serializer_class = TagSerializer
    permission_classes = [IsTagCreateOrAdmin]
    pagination_class = None


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None


class CampaignImageViewSet(viewsets.ModelViewSet):
    queryset = CampaignImage.objects.select_related('campaign').all()
    serializer_class = CampaignImageSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsCampaignImageOwnerOrReadOnly]

    def perform_create(self, serializer):
        campaign = serializer.validated_data['campaign']
        if not self.request.user.is_staff and campaign.owner != self.request.user:
            raise PermissionDenied("You can only upload images to your own campaigns.")
        serializer.save()


class DonationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Donation.objects.none()
    serializer_class = DonationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['campaign']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Donation.objects.none()
        return (
            Donation.objects.filter(user=self.request.user)
            .select_related('user', 'campaign')
            .order_by('-created_at')
        )


class DonateToCampaignView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DonationSerializer

    def post(self, request, campaign_id):
        raw_amount = request.data.get('amount')
        if raw_amount is None or raw_amount == '':
            return Response({'error': 'Donation amount is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            amount = Decimal(str(raw_amount))
        except (InvalidOperation, ValueError, TypeError):
            return Response({'error': 'Invalid donation amount.'}, status=status.HTTP_400_BAD_REQUEST)

        if not amount.is_finite() or amount <= Decimal('0.00'):
            return Response({'error': 'Donation amount must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            try:
                campaign = Campaign.objects.select_for_update().get(id=campaign_id, is_published=True)
            except Campaign.DoesNotExist:
                return Response({'error': 'Campaign not found.'}, status=status.HTTP_404_NOT_FOUND)

            if campaign.status != Campaign.active:
                return Response(
                    {'error': f'Cannot donate to a {campaign.status} campaign.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if campaign.end_date and campaign.end_date < timezone.now():
                return Response(
                    {'error': 'This campaign has ended.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            donation = Donation.objects.create(user=request.user, campaign=campaign, amount=amount)
            campaign.raised_amount = campaign.raised_amount + amount
            update_fields = ['raised_amount']
            if campaign.raised_amount >= campaign.goal_amount:
                campaign.status = Campaign.completed
                update_fields.append('status')
            campaign.save(update_fields=update_fields)

        return Response(
            {
                'status': 'donation created',
                'donation_id': donation.id,
                'raised_amount': campaign.raised_amount,
                'campaign_status': campaign.status,
            },
            status=status.HTTP_201_CREATED,
        )


class RatingViewSet(viewsets.ModelViewSet):
    serializer_class = RatingSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['campaign', 'user']

    def get_queryset(self):
        return Rating.objects.select_related('user', 'campaign').order_by('-created_at')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rating, created = Rating.objects.update_or_create(
            user=request.user,
            campaign=serializer.validated_data['campaign'],
            defaults={'value': serializer.validated_data['value']},
        )
        out = self.get_serializer(rating)
        return Response(
            out.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class CommentViewSet(viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['campaign']

    def get_queryset(self):
        return Comment.objects.select_related('user', 'campaign').order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ReportViewSet(viewsets.ModelViewSet):
    queryset = Report.objects.none()
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Report.objects.none()
        qs = Report.objects.select_related('reporter', 'project', 'comment').order_by('-created_at')
        if self.request.user.is_staff:
            return qs
        return qs.filter(reporter=self.request.user)

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        if 'campaign_id' in kwargs:
            data['report_type'] = Report.PROJECT
            data['project'] = kwargs['campaign_id']
        elif 'comment_id' in kwargs:
            data['report_type'] = Report.COMMENT
            data['comment'] = kwargs['comment_id']
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save(reporter=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        if not request.user.is_staff:
            raise PermissionDenied("Reports cannot be modified after submission.")
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if not request.user.is_staff:
            raise PermissionDenied("Only administrators can delete reports.")
        return super().destroy(request, *args, **kwargs)


class LatestCampaignsView(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return _annotated_published_campaigns().order_by('-start_time')

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())[:5]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
