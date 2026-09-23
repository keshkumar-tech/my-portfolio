"""
Vercel Python serverless entry point for the Django backend.

Vercel's Python runtime looks for a WSGI callable named `app` in this file.
`config.wsgi:application` is the real Django app; we just re-export it, and make
sure the project root is importable no matter which directory Vercel runs from.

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

from config.wsgi import application  # noqa: E402

# Vercel's Python builder discovers this name.
app = application

# Some Vercel Python runtime versions look for `handler` instead of `app`.
handler = application
