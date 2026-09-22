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

# Make `config`, `core`, etc. importable when Vercel executes this file.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from config.wsgi import application  # noqa: E402

# Vercel's Python builder discovers this name.
app = application
