from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError
from decimal import Decimal
from datetime import timedelta
from rest_framework import status
from rest_framework.test import APITestCase
from users.models import CustomUser
from .models import Category, Tag, Campaign, CampaignImage, Donation, Rating, Comment, Report

class CategoryTests(TestCase):
    def test_create_category(self):
        category = Category.objects.create(name="Education")
        self.assertEqual(str(category), "Education")
        self.assertEqual(category.name, "Education")

class TagTests(TestCase):
    def test_create_tag(self):
        tag = Tag.objects.create(name="Urgent")
        self.assertEqual(str(tag), "Urgent")
        self.assertEqual(tag.name, "Urgent")

class CampaignTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email="test@example.com",
            name="Test User",
            password="testpass123"
        )
        self.category = Category.objects.create(name="Education")
        self.campaign = Campaign.objects.create(
            title="Test Campaign",
            description="Test Description",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=30),
            owner=self.user
        )

    def test_campaign_creation(self):
        self.assertEqual(str(self.campaign), "Test Campaign")
        self.assertEqual(self.campaign.raised_amount, Decimal("0.00"))
        self.assertEqual(self.campaign.status, "active")
        self.assertTrue(self.campaign.is_published)
        self.assertFalse(self.campaign.is_featured)

    def test_campaign_donors(self):
        donor = CustomUser.objects.create_user(
            email="donor@example.com",
            name="Donor User",
            password="donorpass123"
        )
        Donation.objects.create(
            user=donor,
            campaign=self.campaign,
            amount=Decimal("100.00")
        )
        self.assertEqual(self.campaign.get_donors().count(), 1)

    def test_campaign_cancel(self):
        self.campaign.goal_amount = Decimal("1000.00")
        self.campaign.raised_amount = Decimal("200.00")
        self.campaign.cancel_project()
        self.assertEqual(self.campaign.status, "failed")

class DonationTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email="test@example.com",
            name="Test User",
            password="testpass123"
        )
        self.category = Category.objects.create(name="Education")
        self.campaign = Campaign.objects.create(
            title="Test Campaign",
            description="Test Description",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=30),
            owner=self.user
        )

    def test_donation_creation(self):
        donation = Donation.objects.create(
            user=self.user,
            campaign=self.campaign,
            amount=Decimal("100.00")
        )
        self.assertEqual(str(donation), f"{self.user.name} donated 100.00 to Test Campaign")

class RatingTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email="test@example.com",
            name="Test User",
            password="testpass123"
        )
        self.category = Category.objects.create(name="Education")
        self.campaign = Campaign.objects.create(
            title="Test Campaign",
            description="Test Description",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=30),
            owner=self.user
        )

    def test_rating_creation(self):
        rating = Rating.objects.create(
            user=self.user,
            campaign=self.campaign,
            value=5
        )
        self.assertEqual(rating.value, 5)
        self.assertEqual(self.campaign.average_rating(), 5.0)

class CommentTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email="test@example.com",
            name="Test User",
            password="testpass123"
        )
        self.category = Category.objects.create(name="Education")
        self.campaign = Campaign.objects.create(
            title="Test Campaign",
            description="Test Description",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=30),
            owner=self.user
        )

    def test_comment_creation(self):
        comment = Comment.objects.create(
            user=self.user,
            campaign=self.campaign,
            text="Test comment"
        )
        self.assertEqual(str(comment), f"Comment by {self.user.name} on Test Campaign")

class ReportTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email="test@example.com",
            name="Test User",
            password="testpass123"
        )
        self.category = Category.objects.create(name="Education")
        self.campaign = Campaign.objects.create(
            title="Test Campaign",
            description="Test Description",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=30),
            owner=self.user
        )

    def test_report_creation(self):
        report = Report.objects.create(
            reporter=self.user,
            report_type="project",
            project=self.campaign,
            reason="Inappropriate content"
        )
        self.assertEqual(str(report), f"Report on Project: Test Campaign")

    def test_comment_report(self):
        comment = Comment.objects.create(
            user=self.user,
            campaign=self.campaign,
            text="Test comment"
        )
        report = Report.objects.create(
            reporter=self.user,
            report_type="comment",
            comment=comment,
            reason="Inappropriate comment"
        )
        self.assertEqual(str(report), f"Report on Comment ID: {comment.id}")


class CoreAPITests(APITestCase):
    def setUp(self):
        self.owner = CustomUser.objects.create_user(
            email="owner@example.com",
            name="Owner User",
            password="StrongPassword123!",
            is_active=True,
        )
        self.other = CustomUser.objects.create_user(
            email="other@example.com",
            name="Other User",
            password="StrongPassword123!",
            is_active=True,
        )
        self.category = Category.objects.create(name="Medical")
        self.tag1 = Tag.objects.create(name="urgent")
        self.tag2 = Tag.objects.create(name="urgent-care")
        self.campaign = Campaign.objects.create(
            title="Help Clinic",
            description="Support local clinic",
            category=self.category,
            goal_amount=Decimal("1000.00"),
            end_date=timezone.now() + timedelta(days=10),
            owner=self.owner,
        )
        self.campaign.tags.add(self.tag1, self.tag2)

    def test_anonymous_access_safety(self):
        self.assertEqual(self.client.get("/campaigns/").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get("/latest-campaigns/").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get("/ratings/").status_code, status.HTTP_200_OK)
        # Private endpoints must reject anonymous users cleanly (401), never 500
        self.assertEqual(self.client.get("/donations/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get("/reports/").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_campaign_search_distinct_and_filters(self):
        res = self.client.get("/campaigns/?search=urgent")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["count"], 1)

        res_cat = self.client.get(f"/campaigns/?category={self.category.id}")
        self.assertEqual(res_cat.data["count"], 1)

    def test_campaign_owner_only_update_and_readonly_featured(self):
        self.client.force_authenticate(user=self.other)
        res = self.client.patch(f"/campaigns/{self.campaign.id}/", {"title": "Hijacked"})
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.owner)
        res_owner = self.client.patch(
            f"/campaigns/{self.campaign.id}/",
            {"title": "Updated Clinic", "is_featured": True},
        )
        self.assertEqual(res_owner.status_code, status.HTTP_200_OK)
        self.campaign.refresh_from_db()
        self.assertEqual(self.campaign.title, "Updated Clinic")
        self.assertFalse(self.campaign.is_featured)

    def test_donation_flow_validation_and_auto_complete(self):
        self.client.force_authenticate(user=self.other)
        bad = self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "-50"})
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        bad_nan = self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "NaN"})
        self.assertEqual(bad_nan.status_code, status.HTTP_400_BAD_REQUEST)

        # Over-goal donation must be refused with exact remaining amount
        over = self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "1500.00"})
        self.assertEqual(over.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(over.data["remaining_amount"], Decimal("1000.00"))
        self.assertIn("1,000.00", over.data["error"])

        ok = self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "1000.00"})
        self.assertEqual(ok.status_code, status.HTTP_201_CREATED)
        self.campaign.refresh_from_db()
        self.assertEqual(self.campaign.raised_amount, Decimal("1000.00"))
        self.assertEqual(self.campaign.status, Campaign.completed)

        # Cannot donate to completed campaign
        after = self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "10"})
        self.assertEqual(after.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cancel_campaign_permissions_and_threshold(self):
        self.client.force_authenticate(user=self.other)
        res_other = self.client.post(f"/campaigns/{self.campaign.id}/cancel/")
        self.assertEqual(res_other.status_code, status.HTTP_403_FORBIDDEN)

        # Raise >= 25% -> cancel rejected
        self.campaign.raised_amount = Decimal("300.00")
        self.campaign.save()
        self.client.force_authenticate(user=self.owner)
        res_over = self.client.post(f"/campaigns/{self.campaign.id}/cancel/")
        self.assertEqual(res_over.status_code, status.HTTP_400_BAD_REQUEST)

        # Under 25% -> cancel succeeds
        self.campaign.raised_amount = Decimal("100.00")
        self.campaign.save()
        res_ok = self.client.post(f"/campaigns/{self.campaign.id}/cancel/")
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.campaign.refresh_from_db()
        self.assertEqual(self.campaign.status, Campaign.failed)

    def test_comments_ratings_donors_and_reports(self):
        self.client.force_authenticate(user=self.other)

        # Comment create & owner-only delete
        c_res = self.client.post(
            "/comments/",
            {"campaign_id": self.campaign.id, "text": "Great cause!"},
        )
        self.assertEqual(c_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(c_res.data["user"], "Other User")
        comment_id = c_res.data["id"]

        self.client.force_authenticate(user=self.owner)
        self.assertEqual(
            self.client.delete(f"/comments/{comment_id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Rating upsert (unique per user + campaign)
        self.client.force_authenticate(user=self.other)
        r1 = self.client.post("/ratings/", {"campaign_id": self.campaign.id, "value": 4})
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        r2 = self.client.post("/ratings/", {"campaign_id": self.campaign.id, "value": 5})
        self.assertEqual(r2.status_code, status.HTTP_200_OK)
        self.assertEqual(Rating.objects.filter(user=self.other, campaign=self.campaign).count(), 1)

        avg = self.client.get(f"/campaigns/{self.campaign.id}/average-rating/")
        self.assertEqual(avg.status_code, status.HTTP_200_OK)
        self.assertEqual(avg.data["average_rating"], 5.0)

        # Report via campaign shortcut endpoint
        rep = self.client.post(
            f"/reports/campaign/{self.campaign.id}/",
            {"reason": "Spam listing"},
        )
        self.assertEqual(rep.status_code, status.HTTP_201_CREATED)
        self.assertEqual(rep.data["project"], self.campaign.id)

        # Donors endpoint
        self.client.post(f"/campaigns/{self.campaign.id}/donate/", {"amount": "25.00"})
        donors = self.client.get(f"/campaigns/{self.campaign.id}/donors/")
        self.assertEqual(donors.status_code, status.HTTP_200_OK)
        self.assertEqual(len(donors.data), 1)
        self.assertEqual(donors.data[0]["name"], "Other User")

    def test_api_docs_available(self):
        self.assertEqual(self.client.get("/api/schema/").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get("/api/docs/").status_code, status.HTTP_200_OK)

    def test_bookmarks_updates_anonymous_donation_stats_and_moderation(self):
        staff = CustomUser.objects.create_superuser(
            email="admin@example.com",
            name="Admin User",
            password="StrongPassword123!",
        )

        # Bookmarks toggle & list
        self.client.force_authenticate(user=self.other)
        b1 = self.client.post(f"/campaigns/{self.campaign.id}/bookmark/")
        self.assertEqual(b1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(b1.data["bookmarked"])
        listed = self.client.get("/bookmarks/")
        self.assertEqual(len(listed.data), 1)
        b2 = self.client.post(f"/campaigns/{self.campaign.id}/bookmark/")
        self.assertFalse(b2.data["bookmarked"])

        # Campaign updates (owner only)
        u_forbidden = self.client.post(
            "/campaign-updates/",
            {"campaign_id": self.campaign.id, "title": "Sneak", "content": "No"},
        )
        self.assertEqual(u_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.owner)
        u_ok = self.client.post(
            "/campaign-updates/",
            {"campaign_id": self.campaign.id, "title": "Milestone 1", "content": "Clinic built!"},
        )
        self.assertEqual(u_ok.status_code, status.HTTP_201_CREATED)
        u_list = self.client.get(f"/campaign-updates/?campaign={self.campaign.id}")
        self.assertEqual(len(u_list.data), 1)

        # Anonymous donation with message + recent-donations privacy
        self.client.force_authenticate(user=self.other)
        don = self.client.post(
            f"/campaigns/{self.campaign.id}/donate/",
            {"amount": "50.00", "message": "Keep going!", "is_anonymous": True},
        )
        self.assertEqual(don.status_code, status.HTTP_201_CREATED)
        recent = self.client.get(f"/campaigns/{self.campaign.id}/recent-donations/")
        self.assertEqual(recent.status_code, status.HTTP_200_OK)
        self.assertEqual(recent.data[0]["donor_name"], "Anonymous Donor")
        self.assertEqual(recent.data[0]["message"], "Keep going!")

        # Platform stats
        stats = self.client.get("/stats/")
        self.assertEqual(stats.status_code, status.HTTP_200_OK)
        self.assertEqual(stats.data["total_campaigns"], 1)
        self.assertEqual(stats.data["total_donations"], 1)

        # Staff moderation: toggle featured & resolve report
        rep = self.client.post(
            f"/reports/campaign/{self.campaign.id}/",
            {"reason": "Check details"},
        )
        report_id = rep.data["id"]
        self.assertEqual(
            self.client.post(f"/campaigns/{self.campaign.id}/toggle-featured/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=staff)
        feat = self.client.post(f"/campaigns/{self.campaign.id}/toggle-featured/")
        self.assertEqual(feat.status_code, status.HTTP_200_OK)
        self.assertTrue(feat.data["is_featured"])

        resolved = self.client.patch(f"/reports/{report_id}/resolve/", {"is_resolved": True})
        self.assertEqual(resolved.status_code, status.HTTP_200_OK)
        self.assertTrue(resolved.data["is_resolved"])

    def test_invalid_image_upload_rejected_server_side(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.client.force_authenticate(user=self.owner)
        fake_img = SimpleUploadedFile("not_an_image.jpg", b"not real image bytes", content_type="image/jpeg")
        res = self.client.post(
            "/campaign-images/",
            {"campaign": self.campaign.id, "image": fake_img},
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

