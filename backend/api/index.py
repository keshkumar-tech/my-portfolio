"""
Vercel Python serverless entry point for the Django backend.

Vercel's Python runtime discovers Python entrypoints by filename - `index.py`
is one of the recognised names - and loads the top-level WSGI callable from it.
For **Django**, that callable must be named `application` (not `app`, which is
reserved for ASGI frameworks such as FastAPI/Flask).

`config.wsgi:application` is the real Django app; we re-export it under the
name Vercel looks for, and make sure the project root is importable no matter
which directory Vercel runs from.

Deploy this `backend/` folder as its OWN Vercel project (root directory =
backend/) — that is the supported way to host the API separately from the React
frontend.
"""
import os
import sys

# Make `config`, `core`, `manage.py`, etc. importable no matter which directory
# Vercel runs this function from. We add three candidates and keep the first one
# that actually contains the Django project (i.e. has `config/settings.py`):
#   1. the parent of this file's directory  -> <project_root>
#   2. the current working directory         -> <project_root> in most builds
#   3. this file's own directory             -> <project_root>/api
_here = os.path.dirname(os.path.abspath(__file__))
_candidates = [
    os.path.dirname(_here),
    os.getcwd(),
    _here,
]
for _path in _candidates:
    if os.path.isfile(os.path.join(_path, "config", "settings.py")):
        if _path not in sys.path:
            sys.path.insert(0, _path)
        break
else:
    # Fallback: nothing matched, still add the parent so the import below can be
    # attempted (and a clear ImportError is raised instead of a silent 404).
    sys.path.insert(0, os.path.dirname(_here))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

# ---------------------------------------------------------------------------
# Static files inside the function bundle.
#
# `collectstatic` runs during the Vercel *build*, but the build container and the
# function container are separate: the generated `staticfiles/` folder does not
# travel into the deployed function, so WhiteNoise warns "No directory at:
# /var/task/staticfiles/" and every /static/ URL 404s (breaking the admin CSS).
#
# Fix: point DJANGO_STATIC_ROOT at /tmp (the only writable path in a Vercel
# Python function) *before* Django reads settings, then let WhiteNoise serve it.
# The folder is populated once per cold start below.
# ---------------------------------------------------------------------------
_STATIC_ROOT = "/tmp/staticfiles"
os.environ.setdefault("DJANGO_STATIC_ROOT", _STATIC_ROOT)

# Populate the static dir BEFORE `config.wsgi` builds the app, because WhiteNoise
# checks that the directory exists when its middleware is instantiated (inside
# the WSGI app). Collecting afterwards is too late - the middleware has already
# decided there is nothing to serve and every /static/ request 404s.
import django  # noqa: E402

django.setup()
os.makedirs(_STATIC_ROOT, exist_ok=True)
from django.core.management import call_command  # noqa: E402

try:
    call_command("collectstatic", interactive=False, verbosity=0)
except Exception:  # noqa: BLE001 - a static hiccup must not kill the API
    pass


from config.wsgi import application  # noqa: E402

# Vercel's Python runtime treats the top-level name `application` as the WSGI
# callable for Django projects. `app` is used by ASGI frameworks (FastAPI/Flask)
# and must NOT be the only exported name here - Vercel resolves Django via
# `application`, so this name is load-bearing.
#
# `app` and `handler` are kept as harmless aliases for older runtime versions.
app = application
handler = application
