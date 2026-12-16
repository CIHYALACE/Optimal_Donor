from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.views.decorators.cache import cache_control
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from users.views import LogoutView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('users/', include('users.urls')),
    path('', include('core.urls')),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/', include('djoser.urls')),
    path('auth/', include('djoser.urls.jwt')),
]

if settings.DEBUG:
    urlpatterns += [
        re_path(
            r'^media/(?P<path>.*)$',
            cache_control(public=True, max_age=86400)(serve),
            {'document_root': settings.MEDIA_ROOT},
        ),
    ]
