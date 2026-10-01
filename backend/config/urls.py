from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from core.views import media_preview


def api_root(request):
    """Health/info endpoint for the bare domain root.

    Without this, ``GET /`` on the deployed API domain matches no URL pattern
    and Django returns a 404 ("This page doesn't exist"), which looks like a
    broken deploy even though the function is running fine.
    """
    return JsonResponse({
        'service': 'Portfolio API',
        'status': 'ok',
        'endpoints': {'api': '/api/', 'admin': '/admin/'},
    })


urlpatterns = [
    path('', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/', include('core.urls')),
    # Serve an uploaded file explicitly *inline* so the browser renders it in an
    # <iframe> (PDF viewer) instead of downloading it. Registered before the
    # static() media catch-all below so it wins for preview requests.
    re_path(r'^media/preview/(?P<path>.+)$', media_preview, name='media-preview'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# In production WhiteNoise serves STATIC_ROOT (admin CSS/JS) from the serverless
# function. It only does that when it can find `STATIC_ROOT` on disk; because
# the folder is produced by `collectstatic` during the Vercel build we explicitly
# point WhiteNoise at it so `/static/...` resolves instead of 404ing.
if not settings.DEBUG:
    urlpatterns += static(
        settings.STATIC_URL, document_root=settings.STATIC_ROOT
    )
