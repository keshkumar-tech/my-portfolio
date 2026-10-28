import os
from pathlib import Path
from datetime import timedelta
BASE_DIR = Path(__file__).resolve().parent.parent
# --------------------------------------------------------------------
# .env loader
#
# The project ships no dotenv dependency, so the backend reads a plain
# `backend/.env` file itself. Values already present in the real environment
# win, so `set OPENROUTER_API_KEY=...` still overrides the file - which is how
# a production deploy should inject secrets.
#
# Format: one KEY=value per line. `#` starts a comment, surrounding quotes are
# stripped, and `export KEY=value` is tolerated (copy/paste from a shell).
#
# A few local-development switches are allowed to OVERRIDE the surrounding
# environment (see _DOTENV_WINS). This matters in practice: a shell that has
# `DEBUG=release` exported - e.g. left behind by `vercel env pull` - used to
# silently force production behaviour onto localhost, disabling Django's media
# route so every uploaded avatar returned 404. Secrets stay environment-first
# as before, so a deploy still injects them safely.
# --------------------------------------------------------------------
_DOTENV_WINS = {'DEBUG', 'DJANGO_SERVE_MEDIA'}


def _load_dotenv(path: Path) -> None:
    if not path.is_file():
        return
    try:
        lines = path.read_text(encoding='utf-8').splitlines()
    except OSError:
        return
    for raw in lines:
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        if line.startswith('export '):
            line = line[len('export '):].lstrip()
        key, sep, value = line.partition('=')
        if not sep:
            continue
        key = key.strip()
        value = value.strip()
        # Strip one layer of matching quotes.
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        # Never clobber a real environment variable, except the dev-only
        # switches listed above, which the local .env is allowed to pin.
        if key and (key in _DOTENV_WINS or key not in os.environ):
            os.environ[key] = value
_load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'django-insecure-CHANGE-THIS-SECRET-KEY-IN-PRODUCTION',
)

# DEBUG defaults to True so local development is unchanged. Production sets
# DEBUG=False in the environment (see vercel.json / Vercel dashboard).
#
# Only explicit true/false-ish values are accepted. Anything else (e.g. the
# `DEBUG=release` that Vercel tooling exports) is treated as False and called
# out, because silently guessing here is how a broken local setup hides.
_DEBUG_RAW = os.environ.get('DEBUG', 'True').strip().lower()
if _DEBUG_RAW in ('1', 'true', 'yes', 'on'):
    DEBUG = True
elif _DEBUG_RAW in ('0', 'false', 'no', 'off', ''):
    DEBUG = False
else:
    import warnings
    warnings.warn(
        f"Unrecognised DEBUG value {_DEBUG_RAW!r} - falling back to DEBUG=False. "
        "Set DEBUG=True (or True/False) in backend/.env for local development.",
        RuntimeWarning,
        stacklevel=2,
    )
    DEBUG = False

# ALLOWED_HOSTS is comma-separated. Defaults to '*' so nothing breaks locally;
# production sets it to the Vercel domain(s), e.g. ".vercel.app,mydomain.com".
ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get('ALLOWED_HOSTS', '*').split(',')
    if h.strip()
]

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'core',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    # WhiteNoise serves Django's static files (admin CSS/JS, DRF browsable API)
    # directly from the serverless function - required in production, harmless
    # in local development where runserver serves them itself.
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    # Placed BEFORE XFrameOptionsMiddleware so its response hook runs AFTER it
    # (Django unwinds middleware in reverse) - that is what lets it replace the
    # blanket X-Frame-Options with a targeted frame-ancestors CSP on media
    # previews, so the document viewer can embed PDFs from the Vite dev origin.
    'core.middleware.MediaFrameHeadersMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

# --------------------------------------------------------------------
# DATABASE
# Local development keeps SQLite (unchanged, zero setup).
# Production sets DATABASE_URL (Vercel Postgres / Neon / Supabase / any
# externally reachable database) and it is used automatically.
# The MySQL block below remains available for a MySQL DATABASE_URL too.
# --------------------------------------------------------------------
DATABASE_URL = os.environ.get('DATABASE_URL', '').strip()

if DATABASE_URL:
    import dj_database_url

    DATABASES = {
        'default': dj_database_url.parse(
            DATABASE_URL,
            conn_max_age=600,
            conn_health_checks=True,
        )
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# WhiteNoise: collect static files into STATIC_ROOT and serve the compressed
# bundles from the serverless function in production.
#
# On Vercel the build-time `staticfiles/` folder does not survive into the
# function bundle, so api/index.py exports DJANGO_STATIC_ROOT=/tmp/staticfiles
# (the only writable path) and runs collectstatic once per cold start there.
# Locally the env var is unset, so this stays the normal repo-local folder.
STATIC_ROOT = Path(os.environ.get('DJANGO_STATIC_ROOT', BASE_DIR / 'staticfiles'))
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        # NOTE: ManifestStaticFilesStorage hashes filenames and needs a
        # `staticfiles.json` manifest to resolve them. On Vercel the manifest
        # was not surviving into the function bundle, so every admin page
        # crashed with "Missing staticfiles manifest entry for
        # 'admin/css/base.css'". CompressedStaticFilesStorage still gzips the
        # assets (the useful half) but resolves them by their plain names, so
        # it needs no manifest and works in the serverless bundle.
        'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage',
    },
}

# Uploaded documents are previewed inline in an <iframe> by the admin UI
# (Documents page) and the portfolio resume viewer. Django's
# XFrameOptionsMiddleware defaults to DENY, which makes the browser refuse to
# render the media PDF inside that frame. SAMEORIGIN keeps the clickjacking
# protection while still allowing our own pages to frame these files.
X_FRAME_OPTIONS = 'SAMEORIGIN'

# Origins additionally allowed to embed uploaded media in an <iframe>.
# The React dev server (Vite) is a different origin from this API, so the
# browser's PDF viewer needs these named explicitly - see media_preview.
FRAME_ANCESTORS = [
    o for o in os.environ.get(
        'FRAME_ANCESTORS',
        'http://localhost:5173 http://127.0.0.1:5173 '
        'http://localhost:4173 http://127.0.0.1:4173',
    ).split()
    if o
]

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_PARSER_CLASSES': (
        'rest_framework.parsers.JSONParser',
        'rest_framework.parsers.MultiPartParser',
        'rest_framework.parsers.FormParser',
    ),
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=6),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
}

CORS_ALLOW_ALL_ORIGINS = True

# --------------------------------------------------------------------
# CORS / CSRF (production)
#
# Locally the frontend (Vite) and this API are different origins, so CORS is
# wide open by default - behaviour unchanged. In production the frontend and
# API share one Vercel domain, but DRF's async admin/login still need the
# deployment's own origin trusted for CSRF.
#
# Set CORS_ALLOWED_ORIGINS and CSRF_TRUSTED_ORIGINS in the Vercel dashboard as
# comma-separated lists, e.g. "https://my-portfolio.vercel.app". When
# CORS_ALLOWED_ORIGINS is set it replaces the allow-all default above.
# --------------------------------------------------------------------
_cors_origins = [
    o.strip()
    for o in os.environ.get('CORS_ALLOWED_ORIGINS', '').split(',')
    if o.strip()
]
if _cors_origins:
    CORS_ALLOW_ALL_ORIGINS = False
    CORS_ALLOWED_ORIGINS = _cors_origins

CSRF_TRUSTED_ORIGINS = [
    o.strip()
    for o in os.environ.get('CSRF_TRUSTED_ORIGINS', '').split(',')
    if o.strip()
]

# Trust the proxy headers Vercel sends so Django builds correct absolute URLs
# and detects HTTPS (needed for secure cookies / CSRF origin checks).
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

# --------------------------------------------------------------------
# AI CHAT AGENT
# Powers the "Ask me anything" chat widget on the portfolio home page.
# Uses OpenRouter (https://openrouter.ai) - get a key from
# https://openrouter.ai/keys and set it as an environment variable, or
# paste it into the default below for local testing.
#
# OPENROUTER_MODELS is a fallback chain: if the first model is rate-limited
# (free tiers share an upstream pool and return 429 under load) the next one
# is tried automatically, so a single busy provider does not break the chat.
# --------------------------------------------------------------------
OPENROUTER_API_KEY = os.environ.get('OPENROUTER_API_KEY', '')
OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
# Order matters: the first model that answers wins.
#
# NOTE ON FREE TIERS: OpenRouter allows only 50 free-model requests per DAY per
# account (shared across every ":free" model), which a busy public portfolio can
# use up in an afternoon. Loading even $10 of credit raises that to 1000/day and
# also unlocks the cheap paid models at the end of this list, which cost a small
# fraction of a cent per message. Until then, the chain below still answers
# until the daily cap is reached, and the view returns a clear message after it.
OPENROUTER_MODELS = [
    m for m in os.environ.get(
        'OPENROUTER_MODELS',
        # Verified live on OpenRouter. Two earlier entries (nex-agi/nex-n2.5-pro
        # and inclusionai/ling-3.0-flash-vl) were retired and answered 404 on
        # every request, silently burning the first slot of the chain - so the
        # list is checked against /api/v1/models when it is changed.
        'nvidia/nemotron-3-super-120b-a12b:free '
        'nvidia/nemotron-3-ultra-550b-a55b:free '
        'qwen/qwen3.8-27b:free '
        'google/gemma-4-31b-it:free '
        # Cheap paid fallbacks - only used once the key has credit.
        'google/gemini-2.5-flash'
    ).split()
    if m
]
# Optional: shown as the referring site on OpenRouter's dashboard.
OPENROUTER_SITE_URL = os.environ.get('OPENROUTER_SITE_URL', 'http://localhost:5173')
OPENROUTER_SITE_NAME = os.environ.get('OPENROUTER_SITE_NAME', 'Portfolio AI Assistant')

# Email (used for Forgot Password OTP). Fill real SMTP creds to send real emails.
# Until then, emails print to console so you can still test the flow.
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
DEFAULT_FROM_EMAIL = 'portfolio@example.com'

# --------------------------------------------------------------------
# WhatsApp notifications
# --------------------------------------------------------------------
# The Contact form mirrors every submission to this number over WhatsApp.
# Two delivery paths are supported and tried in order:
#
#   1. CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/)
#      — a free API that delivers to a personal number. The owner must send
#      "I allow callmebot to send me messages" to +34 644 51 95 23 once to
#      receive an apikey, then set WHATSAPP_CALLMEBOT_APIKEY.
#   2. Twilio WhatsApp (official, needs a paid/sandbox account) — set
#      TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_WHATSAPP_FROM.
#
# With neither configured the message is still saved in the database (and the
# visitor gets the "tap to send on WhatsApp" fallback link in the UI), so the
# feature degrades gracefully instead of failing.
WHATSAPP_NUMBER = os.environ.get('WHATSAPP_NUMBER', '919569648077')

WHATSAPP_CALLMEBOT_APIKEY = os.environ.get('WHATSAPP_CALLMEBOT_APIKEY', '')

TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '')
TWILIO_WHATSAPP_FROM = os.environ.get('TWILIO_WHATSAPP_FROM', '')
