from decimal import Decimal, InvalidOperation
from django.conf import settings
from django.db import transaction
from django.db.models import Avg, Count, Exists, OuterRef, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
import stripe

from users.models import CustomUser
from .models import (
    Bookmark,
    Campaign,
    CampaignImage,
    CampaignUpdate,
    Category,
    Comment,
    Donation,
    Rating,
    Report,
    Tag,
)
from .serializers import (
    BookmarkSerializer,
    CampaignImageSerializer,
    CampaignSerializer,
    CampaignUpdateSerializer,
    CategorySerializer,
    CommentSerializer,
    DonationSerializer,
    RatingSerializer,
    ReportSerializer,
    TagSerializer,
)


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.user.is_staff:
            return True
        owner = (
            getattr(obj, 'owner', None)
            or getattr(obj, 'author', None)
            or getattr(obj, 'user', None)
            or getattr(obj, 'reporter', None)
        )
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


def _annotated_published_campaigns(user=None):
    qs = (
        Campaign.objects.filter(is_published=True)
        .select_related('owner', 'category')
        .prefetch_related('tags', 'images')
        .annotate(avg_rating=Avg('ratings__value'))
    )
    if user and user.is_authenticated:
        qs = qs.annotate(
            user_bookmarked=Exists(
                Bookmark.objects.filter(user=user, campaign=OuterRef('pk'))
            )
        )
    return qs


def _parse_positive_amount(raw_amount):
    if raw_amount is None or raw_amount == '':
        return None, 'Donation amount is required.'
    try:
        amount = Decimal(str(raw_amount))
    except (InvalidOperation, ValueError, TypeError):
        return None, 'Invalid donation amount.'
    if not amount.is_finite() or amount <= Decimal('0.00'):
        return None, 'Donation amount must be greater than zero.'
    return amount.quantize(Decimal('0.01')), None


def _record_donation(user, campaign_id, amount, message='', is_anonymous=False, stripe_session_id=None):
    """Atomically record a donation and update campaign raised_amount/status. Idempotent on stripe_session_id."""
    clean_message = (message or '').strip()[:280]
    with transaction.atomic():
        if stripe_session_id:
            existing = Donation.objects.select_related('campaign').filter(
                stripe_session_id=stripe_session_id
            ).first()
            if existing:
                return existing, existing.campaign, None, status.HTTP_200_OK

        try:
            campaign = Campaign.objects.select_for_update().get(id=campaign_id, is_published=True)
        except Campaign.DoesNotExist:
            return None, None, 'Campaign not found.', status.HTTP_404_NOT_FOUND

        if campaign.status != Campaign.active:
            return None, None, f'Cannot donate to a {campaign.status} campaign.', status.HTTP_400_BAD_REQUEST

        if campaign.end_date and campaign.end_date < timezone.now():
            return None, None, 'This campaign has ended.', status.HTTP_400_BAD_REQUEST

        remaining = (campaign.goal_amount - campaign.raised_amount).quantize(Decimal('0.01'))
        if remaining <= Decimal('0.00'):
            return None, None, 'This campaign has already reached its funding goal.', status.HTTP_400_BAD_REQUEST

        if amount > remaining:
            return (
                None,
                campaign,
                f'Donation exceeds the remaining goal. Only ${remaining:,.2f} is left to reach the ${campaign.goal_amount:,.2f} goal.',
                status.HTTP_400_BAD_REQUEST,
            )

        donation = Donation.objects.create(
            user=user,
            campaign=campaign,
            amount=amount,
            message=clean_message,
            is_anonymous=bool(is_anonymous),
            stripe_session_id=stripe_session_id or None,
        )
        campaign.raised_amount = campaign.raised_amount + amount
        update_fields = ['raised_amount']
        if campaign.raised_amount >= campaign.goal_amount:
            campaign.status = Campaign.completed
            update_fields.append('status')
        campaign.save(update_fields=update_fields)
        return donation, campaign, None, status.HTTP_201_CREATED


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'status', 'is_featured', 'owner', 'tags']
    search_fields = ['title', 'description', 'tags__name']
    ordering_fields = ['start_time', 'raised_amount', 'goal_amount', 'end_date']
    ordering = ['-start_time']

    def get_queryset(self):
        return _annotated_published_campaigns(getattr(self.request, 'user', None)).distinct()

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
        named = (
            Donation.objects.filter(campaign=campaign, is_anonymous=False)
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
                'is_anonymous': False,
            }
            for d in named
        ]
        anon = Donation.objects.filter(campaign=campaign, is_anonymous=True).aggregate(
            total_donated=Sum('amount'),
            donations_count=Count('id'),
        )
        if anon['donations_count']:
            data.append({
                'id': 'anonymous',
                'name': 'Anonymous Supporters',
                'total_donated': anon['total_donated'],
                'donations_count': anon['donations_count'],
                'is_anonymous': True,
            })
        return Response(data)

    def recent_donations(self, request, campaign_id=None):
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        donations = (
            Donation.objects.filter(campaign=campaign)
            .select_related('user')
            .order_by('-created_at')[:20]
        )
        data = [
            {
                'id': d.id,
                'donor_name': 'Anonymous Donor' if d.is_anonymous else d.user.name,
                'amount': d.amount,
                'message': d.message,
                'is_anonymous': d.is_anonymous,
                'created_at': d.created_at,
            }
            for d in donations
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

    def toggle_bookmark(self, request, campaign_id=None):
        if not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        bookmark, created = Bookmark.objects.get_or_create(user=request.user, campaign=campaign)
        if not created:
            bookmark.delete()
            return Response({'bookmarked': False, 'campaign_id': campaign.id})
        return Response({'bookmarked': True, 'campaign_id': campaign.id}, status=status.HTTP_201_CREATED)

    def toggle_featured(self, request, campaign_id=None):
        if not request.user.is_staff:
            raise PermissionDenied("Only staff members can feature or unfeature campaigns.")
        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        campaign.is_featured = not campaign.is_featured
        campaign.save(update_fields=['is_featured'])
        return Response(CampaignSerializer(campaign, context={'request': request}).data)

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


class CampaignUpdateViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignUpdateSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['campaign']
    pagination_class = None

    def get_queryset(self):
        return CampaignUpdate.objects.select_related('author', 'campaign').order_by('-created_at')

    def perform_create(self, serializer):
        campaign = serializer.validated_data['campaign']
        if not self.request.user.is_staff and campaign.owner != self.request.user:
            raise PermissionDenied("Only the campaign owner can post updates.")
        serializer.save(author=self.request.user)


class BookmarkViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Bookmark.objects.none()
    serializer_class = BookmarkSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Bookmark.objects.none()
        return (
            Bookmark.objects.filter(user=self.request.user, campaign__is_published=True)
            .select_related('campaign', 'campaign__owner', 'campaign__category')
            .prefetch_related('campaign__tags', 'campaign__images')
            .order_by('-created_at')
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        bookmark, created = Bookmark.objects.get_or_create(
            user=request.user,
            campaign=serializer.validated_data['campaign'],
        )
        out = self.get_serializer(bookmark)
        return Response(out.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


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


class DonateRequestSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    message = serializers.CharField(max_length=280, required=False, allow_blank=True)
    is_anonymous = serializers.BooleanField(required=False, default=False)


class DonateToCampaignView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DonateRequestSerializer

    @extend_schema(request=DonateRequestSerializer)
    def post(self, request, campaign_id):
        amount, err = _parse_positive_amount(request.data.get('amount'))
        if err:
            return Response({'error': err}, status=status.HTTP_400_BAD_REQUEST)

        donation, campaign, error_msg, http_status = _record_donation(
            user=request.user,
            campaign_id=campaign_id,
            amount=amount,
            message=request.data.get('message', ''),
            is_anonymous=request.data.get('is_anonymous', False),
        )
        if error_msg:
            payload = {'error': error_msg}
            if campaign is not None:
                remaining = max(Decimal('0.00'), (campaign.goal_amount - campaign.raised_amount).quantize(Decimal('0.01')))
                payload['remaining_amount'] = remaining
            return Response(payload, status=http_status)

        return Response(
            {
                'status': 'donation created',
                'donation_id': donation.id,
                'raised_amount': campaign.raised_amount,
                'campaign_status': campaign.status,
            },
            status=http_status,
        )


class CreateStripeCheckoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = DonateRequestSerializer

    @extend_schema(request=DonateRequestSerializer)
    def post(self, request, campaign_id):
        amount, err = _parse_positive_amount(request.data.get('amount'))
        if err:
            return Response({'error': err}, status=status.HTTP_400_BAD_REQUEST)

        campaign = get_object_or_404(Campaign, id=campaign_id, is_published=True)
        if campaign.status != Campaign.active or (campaign.end_date and campaign.end_date < timezone.now()):
            return Response({'error': 'This campaign is no longer accepting donations.'}, status=status.HTTP_400_BAD_REQUEST)

        remaining = (campaign.goal_amount - campaign.raised_amount).quantize(Decimal('0.01'))
        if remaining <= Decimal('0.00'):
            return Response(
                {'error': 'This campaign has already reached its funding goal.', 'remaining_amount': Decimal('0.00')},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if amount > remaining:
            return Response(
                {
                    'error': f'Donation exceeds the remaining goal. Only ${remaining:,.2f} is left to reach the ${campaign.goal_amount:,.2f} goal.',
                    'remaining_amount': remaining,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not settings.STRIPE_SECRET_KEY:
            return Response(
                {
                    'mode': 'direct',
                    'message': 'Stripe test key not configured; use direct checkout mode.',
                },
                status=status.HTTP_200_OK,
            )

        stripe.api_key = settings.STRIPE_SECRET_KEY
        message = (request.data.get('message') or '').strip()[:280]
        is_anonymous = bool(request.data.get('is_anonymous', False))

        try:
            session = stripe.checkout.Session.create(
                mode='payment',
                payment_method_types=['card'],
                line_items=[
                    {
                        'price_data': {
                            'currency': 'usd',
                            'unit_amount': int(amount * 100),
                            'product_data': {
                                'name': f'Donation to {campaign.title}',
                            },
                        },
                        'quantity': 1,
                    }
                ],
                metadata={
                    'campaign_id': str(campaign.id),
                    'user_id': str(request.user.id),
                    'message': message,
                    'is_anonymous': '1' if is_anonymous else '0',
                },
                success_url=f"{settings.FRONTEND_URL}/campaigns/{campaign.id}?checkout_session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{settings.FRONTEND_URL}/campaigns/{campaign.id}?checkout_cancelled=1",
            )
            return Response({'mode': 'stripe', 'checkout_url': session.url, 'session_id': session.id})
        except stripe.error.StripeError:
            return Response({'error': 'Unable to initialize Stripe Checkout session.'}, status=status.HTTP_502_BAD_GATEWAY)


class ConfirmCheckoutRequestSerializer(serializers.Serializer):
    session_id = serializers.CharField(required=True)


class ConfirmStripeCheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ConfirmCheckoutRequestSerializer

    @extend_schema(request=ConfirmCheckoutRequestSerializer)
    def post(self, request, campaign_id):
        if not settings.STRIPE_SECRET_KEY:
            return Response({'error': 'Stripe is not configured.'}, status=status.HTTP_400_BAD_REQUEST)

        session_id = request.data.get('session_id')
        if not session_id:
            return Response({'error': 'session_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            session = stripe.checkout.Session.retrieve(session_id)
        except stripe.error.StripeError:
            return Response({'error': 'Invalid Stripe session.'}, status=status.HTTP_400_BAD_REQUEST)

        if session.payment_status != 'paid':
            return Response({'error': 'Payment has not completed.'}, status=status.HTTP_400_BAD_REQUEST)

        metadata = session.metadata or {}
        if str(metadata.get('campaign_id')) != str(campaign_id) or str(metadata.get('user_id')) != str(request.user.id):
            raise PermissionDenied("Checkout session does not match this user or campaign.")

        amount = (Decimal(session.amount_total) / Decimal('100')).quantize(Decimal('0.01'))
        donation, campaign, error_msg, http_status = _record_donation(
            user=request.user,
            campaign_id=campaign_id,
            amount=amount,
            message=metadata.get('message', ''),
            is_anonymous=metadata.get('is_anonymous') == '1',
            stripe_session_id=session.id,
        )
        if error_msg:
            payload = {'error': error_msg}
            if campaign is not None:
                remaining = max(Decimal('0.00'), (campaign.goal_amount - campaign.raised_amount).quantize(Decimal('0.01')))
                payload['remaining_amount'] = remaining
            return Response(payload, status=http_status)

        return Response(
            {
                'status': 'donation confirmed',
                'donation_id': donation.id,
                'raised_amount': campaign.raised_amount,
                'campaign_status': campaign.status,
            },
            status=http_status,
        )


@method_decorator(csrf_exempt, name='dispatch')
class StripeWebhookView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    @extend_schema(exclude=True)
    def post(self, request):
        if not settings.STRIPE_SECRET_KEY or not settings.STRIPE_WEBHOOK_SECRET:
            return Response({'error': 'Stripe webhook not configured.'}, status=status.HTTP_400_BAD_REQUEST)

        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')
        try:
            event = stripe.Webhook.construct_event(payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
        except (ValueError, stripe.error.SignatureVerificationError):
            return Response({'error': 'Invalid signature.'}, status=status.HTTP_400_BAD_REQUEST)

        if event.get('type') == 'checkout.session.completed':
            session = event['data']['object']
            metadata = session.get('metadata') or {}
            user_id = metadata.get('user_id')
            campaign_id = metadata.get('campaign_id')
            amount_total = session.get('amount_total')
            if user_id and campaign_id and amount_total:
                user = CustomUser.objects.filter(id=user_id).first()
                if user:
                    amount = (Decimal(amount_total) / Decimal('100')).quantize(Decimal('0.01'))
                    _record_donation(
                        user=user,
                        campaign_id=int(campaign_id),
                        amount=amount,
                        message=metadata.get('message', ''),
                        is_anonymous=metadata.get('is_anonymous') == '1',
                        stripe_session_id=session.get('id'),
                    )

        return Response({'received': True})


class PlatformStatsSerializer(serializers.Serializer):
    total_raised = serializers.DecimalField(max_digits=14, decimal_places=2)
    total_campaigns = serializers.IntegerField()
    active_campaigns = serializers.IntegerField()
    completed_campaigns = serializers.IntegerField()
    total_donors = serializers.IntegerField()
    total_donations = serializers.IntegerField()
    stripe_enabled = serializers.BooleanField()


class PlatformStatsView(APIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = PlatformStatsSerializer

    @extend_schema(responses=PlatformStatsSerializer)
    def get(self, request):
        published = Campaign.objects.filter(is_published=True)
        donation_agg = Donation.objects.aggregate(
            total_raised=Sum('amount'),
            total_donations=Count('id'),
            total_donors=Count('user', distinct=True),
        )
        campaign_raised = published.aggregate(total=Sum('raised_amount'))['total'] or Decimal('0.00')
        total_raised = max(donation_agg['total_raised'] or Decimal('0.00'), campaign_raised)

        return Response({
            'total_raised': total_raised,
            'total_campaigns': published.count(),
            'active_campaigns': published.filter(status=Campaign.active).count(),
            'completed_campaigns': published.filter(status=Campaign.completed).count(),
            'total_donors': donation_agg['total_donors'] or 0,
            'total_donations': donation_agg['total_donations'] or 0,
            'stripe_enabled': bool(settings.STRIPE_SECRET_KEY),
        })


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

    @action(detail=True, methods=['patch'], url_path='resolve')
    def resolve(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied("Only administrators can resolve reports.")
        report = self.get_object()
        next_state = request.data.get('is_resolved', not report.is_resolved)
        report.is_resolved = bool(next_state)
        report.save(update_fields=['is_resolved'])
        return Response(self.get_serializer(report).data)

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
        return _annotated_published_campaigns(getattr(self.request, 'user', None)).order_by('-start_time')

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())[:5]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
