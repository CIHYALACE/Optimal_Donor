from decimal import Decimal
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Avg
from django.utils import timezone
from users.models import CustomUser
from .validators import validate_uploaded_image


class Category(models.Model):
    name = models.CharField(max_length=255, unique=True)

    def __str__(self):
        return self.name


class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class Campaign(models.Model):
    active = 'active'
    completed = 'completed'
    failed = 'failed'

    STATUS_CHOICES = [
        (active, 'Active'),
        (completed, 'Completed'),
        (failed, 'Failed'),
    ]

    title = models.CharField(max_length=255)
    description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name="campaigns")
    goal_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    raised_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    start_time = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField()
    owner = models.ForeignKey('users.CustomUser', on_delete=models.CASCADE, related_name='campaigns')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=active)
    is_published = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    tags = models.ManyToManyField(Tag, related_name="campaigns", blank=True)

    class Meta:
        indexes = [
            models.Index(fields=['is_published', '-start_time'], name='camp_pub_start_idx'),
            models.Index(fields=['status'], name='camp_status_idx'),
            models.Index(fields=['is_featured'], name='camp_featured_idx'),
            models.Index(fields=['end_date'], name='camp_end_date_idx'),
        ]

    def __str__(self):
        return self.title

    def get_donors(self):
        return CustomUser.objects.filter(donations__campaign=self).distinct()

    def cancel_project(self):
        if self.raised_amount < (Decimal('0.25') * self.goal_amount):
            self.status = self.failed
            self.save(update_fields=['status'])
            return True
        return False

    def average_rating(self):
        if hasattr(self, 'avg_rating') and self.avg_rating is not None:
            return float(self.avg_rating)
        return float(self.ratings.aggregate(Avg('value'))['value__avg'] or 0)


class CampaignImage(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(
        upload_to='campaign_images/',
        validators=[validate_uploaded_image],
    )

    def __str__(self):
        return f"Image for {self.campaign.title}"


class CampaignUpdate(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='updates')
    author = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='campaign_updates')
    title = models.CharField(max_length=200)
    content = models.TextField()
    image = models.ImageField(
        upload_to='campaign_updates/',
        blank=True,
        null=True,
        validators=[validate_uploaded_image],
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['campaign', '-created_at'], name='upd_camp_created_idx'),
        ]

    def __str__(self):
        return f"Update '{self.title}' on {self.campaign.title}"


class Bookmark(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='bookmarks')
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['user', 'campaign'], name='unique_user_campaign_bookmark'),
        ]

    def __str__(self):
        return f"{self.user.name} bookmarked {self.campaign.title}"


class Donation(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='donations')
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='donations')
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
    )
    message = models.CharField(max_length=280, blank=True, default='')
    is_anonymous = models.BooleanField(default=False)
    stripe_session_id = models.CharField(max_length=255, blank=True, null=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        indexes = [
            models.Index(fields=['campaign', '-created_at'], name='don_camp_created_idx'),
            models.Index(fields=['user', '-created_at'], name='don_user_created_idx'),
        ]

    def __str__(self):
        return f"{self.user.name} donated {self.amount} to {self.campaign.title}"


class Rating(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='ratings')
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='ratings')
    value = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'campaign'], name='unique_user_campaign_rating'),
        ]

    def __str__(self):
        return f"{self.user.name} rated {self.campaign.title} {self.value}/5"


class Comment(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='comments')
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name='comments')
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        indexes = [
            models.Index(fields=['campaign', '-created_at'], name='comm_camp_created_idx'),
        ]

    def __str__(self):
        return f"Comment by {self.user.name} on {self.campaign.title}"


class Report(models.Model):
    PROJECT = 'project'
    COMMENT = 'comment'
    REPORT_CHOICES = [
        (PROJECT, 'Project'),
        (COMMENT, 'Comment'),
    ]

    reporter = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='reports')
    report_type = models.CharField(max_length=10, choices=REPORT_CHOICES)
    project = models.ForeignKey(Campaign, on_delete=models.CASCADE, null=True, blank=True, related_name='reports')
    comment = models.ForeignKey(Comment, on_delete=models.CASCADE, null=True, blank=True, related_name='reports')
    reason = models.TextField()
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    def __str__(self):
        if self.project:
            return f"Report on Project: {self.project.title}"
        if self.comment:
            return f"Report on Comment ID: {self.comment.id}"
        return f"Report #{self.id}"
