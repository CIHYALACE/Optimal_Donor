from decimal import Decimal
from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers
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


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name']


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name']


class CampaignImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CampaignImage
        fields = ['id', 'campaign', 'image']


class CampaignUpdateSerializer(serializers.ModelSerializer):
    author = serializers.ReadOnlyField(source='author.name')
    author_id = serializers.ReadOnlyField(source='author.id')
    campaign_id = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.all(), source='campaign'
    )

    class Meta:
        model = CampaignUpdate
        fields = ['id', 'campaign_id', 'author', 'author_id', 'title', 'content', 'image', 'created_at']
        read_only_fields = ['id', 'author', 'author_id', 'created_at']


class CampaignSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source='owner.name')
    owner_id = serializers.ReadOnlyField(source='owner.id')
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source='category', write_only=True
    )
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        queryset=Tag.objects.all(), source='tags', many=True, write_only=True, required=False
    )
    images = CampaignImageSerializer(many=True, read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    is_published = serializers.BooleanField(default=True)
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Campaign
        fields = [
            'id', 'title', 'description', 'category', 'category_id', 'goal_amount', 'raised_amount',
            'start_time', 'end_date', 'owner', 'owner_id', 'status', 'tags', 'tag_ids', 'images',
            'average_rating', 'is_published', 'is_featured', 'is_bookmarked',
        ]
        read_only_fields = [
            'id', 'start_time', 'raised_amount', 'owner', 'owner_id',
            'status', 'is_featured', 'is_bookmarked',
        ]

    @extend_schema_field(serializers.BooleanField())
    def get_is_bookmarked(self, obj) -> bool:
        if hasattr(obj, 'user_bookmarked'):
            return bool(obj.user_bookmarked)
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Bookmark.objects.filter(user=request.user, campaign=obj).exists()
        return False

    def validate_goal_amount(self, value):
        if value <= Decimal('0.00'):
            raise serializers.ValidationError("Goal amount must be greater than zero.")
        return value

    def validate(self, attrs):
        end_date = attrs.get('end_date')
        if end_date is not None:
            reference_time = self.instance.start_time if self.instance else timezone.now()
            if end_date <= reference_time:
                raise serializers.ValidationError({"end_date": "End date must be in the future."})
        return attrs


class BookmarkSerializer(serializers.ModelSerializer):
    campaign = CampaignSerializer(read_only=True)
    campaign_id = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.filter(is_published=True), source='campaign', write_only=True
    )

    class Meta:
        model = Bookmark
        fields = ['id', 'campaign', 'campaign_id', 'created_at']
        read_only_fields = ['id', 'campaign', 'created_at']


class DonationSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.name')
    user_id = serializers.ReadOnlyField(source='user.id')
    campaign = serializers.ReadOnlyField(source='campaign.title')
    campaign_id = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.all(), source='campaign'
    )

    class Meta:
        model = Donation
        fields = [
            'id', 'user', 'user_id', 'campaign', 'campaign_id',
            'amount', 'message', 'is_anonymous', 'created_at',
        ]
        read_only_fields = ['id', 'user', 'user_id', 'campaign', 'created_at']


class RatingSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.name')
    user_id = serializers.ReadOnlyField(source='user.id')
    campaign = serializers.ReadOnlyField(source='campaign.title')
    campaign_id = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.all(), source='campaign'
    )

    class Meta:
        model = Rating
        fields = ['id', 'user', 'user_id', 'campaign', 'campaign_id', 'value', 'created_at']
        read_only_fields = ['id', 'user', 'user_id', 'campaign', 'created_at']


class CommentSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.name')
    user_id = serializers.ReadOnlyField(source='user.id')
    campaign = serializers.ReadOnlyField(source='campaign.title')
    campaign_id = serializers.PrimaryKeyRelatedField(
        queryset=Campaign.objects.all(), source='campaign'
    )

    class Meta:
        model = Comment
        fields = ['id', 'user', 'user_id', 'campaign', 'campaign_id', 'text', 'created_at']
        read_only_fields = ['id', 'user', 'user_id', 'campaign', 'created_at']


class ReportSerializer(serializers.ModelSerializer):
    reporter = serializers.ReadOnlyField(source='reporter.name')
    project_title = serializers.CharField(source='project.title', read_only=True)
    comment_id = serializers.IntegerField(source='comment.id', read_only=True)
    comment_text = serializers.CharField(source='comment.text', read_only=True)

    class Meta:
        model = Report
        fields = [
            'id', 'reporter', 'report_type', 'project', 'project_title',
            'comment', 'comment_id', 'comment_text', 'reason', 'is_resolved', 'created_at',
        ]
        read_only_fields = ['id', 'reporter', 'is_resolved', 'created_at']

    def validate(self, attrs):
        report_type = attrs.get('report_type', getattr(self.instance, 'report_type', None))
        project = attrs.get('project', getattr(self.instance, 'project', None))
        comment = attrs.get('comment', getattr(self.instance, 'comment', None))

        if report_type == Report.PROJECT:
            if not project:
                raise serializers.ValidationError({"project": "A project must be specified for project reports."})
            if comment:
                raise serializers.ValidationError({"comment": "Comment must be empty for project reports."})
        elif report_type == Report.COMMENT:
            if not comment:
                raise serializers.ValidationError({"comment": "A comment must be specified for comment reports."})
            if project:
                raise serializers.ValidationError({"project": "Project must be empty for comment reports."})
        return attrs
