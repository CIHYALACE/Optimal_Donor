from django.contrib import admin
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


class CampaignAdmin(admin.ModelAdmin):
    list_display = ('title', 'owner', 'goal_amount', 'raised_amount', 'start_time', 'end_date', 'status', 'is_featured')
    search_fields = ('title', 'owner__email', 'owner__name')
    list_filter = ('status', 'category', 'is_featured', 'is_published')
    ordering = ('-start_time',)
    date_hierarchy = 'start_time'
    list_per_page = 20


admin.site.register(Campaign, CampaignAdmin)


class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)
    ordering = ('name',)


admin.site.register(Category, CategoryAdmin)


class TagAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)
    ordering = ('name',)


admin.site.register(Tag, TagAdmin)


class CampaignImageAdmin(admin.ModelAdmin):
    list_display = ('campaign', 'image')
    search_fields = ('campaign__title',)
    ordering = ('campaign__title',)


admin.site.register(CampaignImage, CampaignImageAdmin)


class CampaignUpdateAdmin(admin.ModelAdmin):
    list_display = ('title', 'campaign', 'author', 'created_at')
    search_fields = ('title', 'campaign__title', 'author__name')
    ordering = ('-created_at',)


admin.site.register(CampaignUpdate, CampaignUpdateAdmin)


class BookmarkAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'created_at')
    search_fields = ('user__email', 'campaign__title')
    ordering = ('-created_at',)


admin.site.register(Bookmark, BookmarkAdmin)


class DonationAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'amount', 'is_anonymous', 'created_at')
    search_fields = ('user__email', 'user__name', 'campaign__title')
    list_filter = ('is_anonymous',)
    ordering = ('-created_at',)


admin.site.register(Donation, DonationAdmin)


class RatingAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'value', 'created_at')
    search_fields = ('user__email', 'user__name', 'campaign__title')
    ordering = ('-created_at',)


admin.site.register(Rating, RatingAdmin)


class CommentAdmin(admin.ModelAdmin):
    list_display = ('user', 'campaign', 'text', 'created_at')
    search_fields = ('user__email', 'user__name', 'campaign__title')
    ordering = ('-created_at',)


admin.site.register(Comment, CommentAdmin)


class ReportAdmin(admin.ModelAdmin):
    list_display = ('id', 'reporter', 'report_type', 'project', 'comment', 'is_resolved', 'created_at')
    search_fields = ('reporter__email', 'reporter__name', 'reason')
    list_filter = ('report_type', 'is_resolved')
    ordering = ('-created_at',)


admin.site.register(Report, ReportAdmin)
