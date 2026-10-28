import os

from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include, re_path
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

# Serve uploaded media (profile avatars, project thumbnails, documents, ...).
#
# This used to be `if settings.DEBUG: urlpatterns += static(...)`, which broke
# local development whenever DEBUG happened to be False (e.g. a `DEBUG=release`
# environment variable pulled in from a deploy, or exported by a shell). The API
# still returned the correct `/media/...` URL, but Django never registered the
# route, so every uploaded image answered 404 and the UI showed a blank avatar.
#
# NOTE: we deliberately do NOT use `django.conf.urls.static.static()` here - that
# helper returns an empty list whenever settings.DEBUG is False (see its source),
# so it can never serve media in this situation. Routing through `media_preview`
# instead keeps the path confinement + inline Content-Disposition and works
# regardless of DEBUG.
#
# Enabled unless the deployment opts out via DJANGO_SERVE_MEDIA=False (on Vercel
# the serverless bundle cannot persist uploads anyway, so production sets it off).
_SERVE_MEDIA = os.environ.get('DJANGO_SERVE_MEDIA', 'True').lower() in ('1', 'true', 'yes', 'on')
if _SERVE_MEDIA:
    urlpatterns += [
        re_path(r'^media/(?P<path>.+)$', media_preview, name='media-serve'),
    ]
