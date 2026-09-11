"""Project middleware."""


class MediaFrameHeadersMiddleware:
    """Relax clickjacking headers for uploaded-media preview responses only.

    Django's ``XFrameOptionsMiddleware`` sets ``X-Frame-Options: DENY/SAMEORIGIN``
    on *every* response, and it runs after the view - so a view cannot remove it
    by deleting the header itself.

    The admin Documents page renders PDFs inside an ``<iframe>``. In local
    development the frontend (``localhost:5173``) and this API
    (``127.0.0.1:8000``) are different origins, so both ``DENY`` and
    ``SAMEORIGIN`` make the browser refuse to display the PDF at all - the frame
    renders blank while images (which use ``<img>`` and ignore these headers)
    work fine.

    For the preview endpoint only, this swaps the blanket XFO for a
    ``frame-ancestors`` CSP listing the origins allowed to embed the file, then
    drops XFO because browsers give it precedence over CSP. Everything else on
    the site keeps the default protection.
    """

    PREVIEW_PREFIX = '/media/preview/'

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        if request.path.startswith(self.PREVIEW_PREFIX):
            from django.conf import settings

            ancestors = getattr(settings, 'FRAME_ANCESTORS', [])
            response['Content-Security-Policy'] = (
                "frame-ancestors 'self' " + ' '.join(ancestors)
            ).strip()
            if 'X-Frame-Options' in response:
                del response['X-Frame-Options']

        return response
