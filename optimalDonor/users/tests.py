from rest_framework import status
from rest_framework.test import APITestCase

from .models import CustomUser, UserProfile


class UsersSecurityAndProfileTests(APITestCase):
    def setUp(self):
        self.alice = CustomUser.objects.create_user(
            email="alice@example.com",
            name="Alice",
            password="StrongPassword123!",
            is_active=True,
        )
        self.bob = CustomUser.objects.create_user(
            email="bob@example.com",
            name="Bob",
            password="StrongPassword123!",
            is_active=True,
        )

    def test_idor_blocked_on_users_and_profiles(self):
        self.client.force_authenticate(user=self.alice)
        bob_profile = UserProfile.objects.get(user=self.bob)

        # Alice cannot read, update, or delete Bob or Bob's profile
        self.assertEqual(self.client.get(f"/users/{self.bob.id}/").status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(
            self.client.patch(f"/users/{self.bob.id}/", {"name": "Hacked"}).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.patch(f"/users/profiles/{bob_profile.id}/", {"bio": "Hacked"}).status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_profile_me_json_patch_and_nested_restrictions(self):
        self.client.force_authenticate(user=self.alice)
        res = self.client.get("/users/profiles/me/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["email"], "alice@example.com")

        patch_res = self.client.patch(
            "/users/profiles/me/",
            {
                "name": "Alice Updated",
                "bio": "Helping others",
                "location": "Cairo",
                "user": {"email": "hijack@example.com"},
            },
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.alice.refresh_from_db()
        self.assertEqual(self.alice.name, "Alice Updated")
        # Email remains read-only on profile updates
        self.assertEqual(self.alice.email, "alice@example.com")

    def test_password_validator_enforced_on_registration(self):
        res = self.client.post(
            "/auth/users/",
            {"email": "weak@example.com", "name": "Weak", "password": "123"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_blank_phone_number_normalized_to_none(self):
        u1 = CustomUser.objects.create_user(
            email="u1@example.com", name="U1", password="StrongPassword123!", phone_number=""
        )
        u2 = CustomUser.objects.create_user(
            email="u2@example.com", name="U2", password="StrongPassword123!", phone_number=""
        )
        self.assertIsNone(u1.phone_number)
        self.assertIsNone(u2.phone_number)

    def test_logout_blacklists_refresh_token(self):
        login = self.client.post(
            "/auth/jwt/create/",
            {"email": "alice@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        access = login.data["access"]
        refresh = login.data["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        logout = self.client.post("/auth/logout/", {"refresh": refresh}, format="json")
        self.assertEqual(logout.status_code, status.HTTP_205_RESET_CONTENT)

        # Blacklisted refresh token must be rejected
        reuse = self.client.post("/auth/jwt/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(reuse.status_code, status.HTTP_401_UNAUTHORIZED)
