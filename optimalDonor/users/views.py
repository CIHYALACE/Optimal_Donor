from django.conf import settings
from django.db.models import Sum
from django.shortcuts import redirect
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CustomUser, UserProfile
from .serializers import CustomUserSerializer, UserProfileSerializer


class IsSelfOrAdmin(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True
        if isinstance(obj, UserProfile):
            return obj.user == request.user
        return obj == request.user


class CustomUserViewSet(viewsets.ModelViewSet):
    queryset = CustomUser.objects.none()
    serializer_class = CustomUserSerializer
    permission_classes = [permissions.IsAuthenticated, IsSelfOrAdmin]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CustomUser.objects.none()
        if self.request.user.is_staff:
            return CustomUser.objects.all()
        return CustomUser.objects.filter(pk=self.request.user.pk)

    def perform_create(self, serializer):
        if not self.request.user.is_staff:
            raise PermissionDenied("Use /auth/users/ to register a new account.")
        serializer.save()


class UserProfileViewSet(viewsets.ModelViewSet):
    queryset = UserProfile.objects.none()
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated, IsSelfOrAdmin]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return UserProfile.objects.none()
        qs = UserProfile.objects.select_related('user').annotate(
            annotated_total_donations=Sum('user__donations__amount')
        )
        if self.request.user.is_staff:
            return qs
        return qs.filter(user=self.request.user)

    def perform_create(self, serializer):
        if not self.request.user.is_staff:
            raise PermissionDenied("Profiles are created automatically for each user.")
        serializer.save()

    @action(detail=False, methods=['get', 'put', 'patch'], url_path='me')
    def me(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        if request.method == 'GET':
            serializer = self.get_serializer(profile)
            return Response(serializer.data)
        partial = request.method == 'PATCH'
        serializer = self.get_serializer(profile, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class DeleteAccountView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, user_id):
        if not request.user.is_staff and request.user.id != user_id:
            raise PermissionDenied("You do not have permission to delete this account.")
        try:
            user = CustomUser.objects.get(id=user_id)
            user.delete()
            return Response(
                {"message": "Account deleted successfully."},
                status=status.HTTP_204_NO_CONTENT,
            )
        except CustomUser.DoesNotExist:
            return Response(
                {"error": "User not found."},
                status=status.HTTP_404_NOT_FOUND,
            )


def activate_redirect(request, uid, token):
    return redirect(f"{settings.FRONTEND_URL}/users/activate/{uid}/{token}")
