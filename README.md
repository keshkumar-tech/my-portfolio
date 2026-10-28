<div align="center">

# 💼 Kesh Kumar — Personal Portfolio

**A full-stack, self-hosted portfolio + private knowledge base + admin CMS — one Django API, three clients.**

[![Django](https://img.shields.io/badge/Django-5.x-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/DRF-3.15+-A30000?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Expo](https://img.shields.io/badge/Expo-52-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![Postgres](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech/)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)

[Live site](https://my-portfolio-51mz8b5rx-keshkumar-tech.vercel.app) · [Repo](https://github.com/keshkumar-tech/my-portfolio) · [Deployment notes](DEPLOYMENT.md) · [Mobile app docs](mobile/README.md)

</div>

---

## ✨ What is this?

Most portfolio sites are a static page that has to be re-deployed every time you
change a line of text. This one is the opposite: **every piece of content is a
row in a database**, and the site, the admin dashboard and the Android app are
just three clients of the same REST API.

```
                        ┌────────────────────────────┐
                        │      DJANGO REST API       │
                        │   backend/  (DRF + JWT)    │
                        └─────────────┬──────────────┘
                                      │  HTTPS / JSON
              ┌───────────────────────┼───────────────────────┐
              │                       │                       │
      React Website            Admin Dashboard           Android App
      (frontend/)              (frontend/ /admin)        (mobile/ — Expo)
```

Edit a skill in the Android app → it is on the website on the next refresh.
Upload a certificate from the dashboard → it shows on both clients instantly.
Nothing is hard-coded, nothing is duplicated.

---

## 🚀 Feature Highlights

### Public portfolio (`/`)

- Animated **hero** with a typewriter effect and parallax tilt cards
- **About**, **Skills** (category + proficiency bars), **Experience**, **Education** (timeline), **Projects**, **Achievements** (certificates), **Contact**
- **Projects** split into _Web_ and _App_ tabs, paginated, with live/repo links and a highlight-on-hash scroll
- **AI assistant** — a floating "Ask me anything" chat widget, grounded in the owner's real data (education, projects, skills), answering in **English, Hindi or Hinglish** depending on how you write
- **Contact form** → saved to the DB **and** mirrored to WhatsApp (CallMeBot / Twilio) so nothing is missed
- **Dark / light / system** theme, persisted; every colour is a CSS token
- **Development Notes** — a searchable tree of notes with in-browser preview for images, PDF, Excel and text

### Admin CMS (`/admin`)

- **JWT auth** (6 h access / 7 d refresh, silent refresh on 401) with **forgot-password via OTP**
- **Role-based access**: `admin` = full access, `viewer` = read-only (enforced **server-side** with `IsAdminRole`, not just hidden buttons)
- **Dashboard** with charts, KPIs and a **Recent Activity** feed showing _what changed_ (field-level diffs)
- Full CRUD for projects, project folders/files, skills, experience, education, certificates, resumes, social links, FAQs and site content
- **Code Viewer** — a Prism-highlighted, editable file browser for project source, with ZIP upload + **auto-extract**
- **Resume manager**, **certificates** (PDF auto-converted to an image preview)
- **Personal documents** — admin-only, hard-locked at the API level
- **Team / access management** — invite viewers or admins
- **Frontend content editor** — change any text on the public site without touching code (`SiteContent` key/value store)

### Android app (`mobile/`)

- Native **React Native + Expo Router** client — _not_ a WebView wrapper
- Full parity with the public site **and** all 16 admin screens
- JWTs in **Android Keystore** (`expo-secure-store`), refresh interceptor, offline retry states
- Release APK build documented in [`mobile/README.md`](mobile/README.md)

---

## 🧱 Tech Stack

| Layer        | Technology                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Backend**  | Python, Django 5, Django REST Framework, SimpleJWT, CORS headers, WhiteNoise                                           |
| **Database** | SQLite (local) → PostgreSQL / Neon (production) via `dj-database-url`; MySQL supported                                 |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS 4, Framer Motion, Lenis, Lucide, Recharts, Prism.js, react-pdf, SheetJS |
| **Mobile**   | Expo 52, React Native 0.76, expo-router, expo-secure-store, react-native-svg                                           |
| **AI**       | OpenRouter chat completions with a fallback model chain                                                                |
| **Deploy**   | Vercel (frontend + serverless Python API), Render (`render.yaml`) as an alternative                                    |

---

## 📁 Project Structure

```
my-portfolio/
├── backend/                    # Django REST API
│   ├── config/                 # settings, urls, wsgi/asgi
│   ├── core/                   # models, serializers, views, admin, AI knowledge
│   │   └── management/commands/ # seed_data, train_chat_agent
│   ├── api/index.py            # Vercel serverless entry point
│   ├── requirements.txt
│   ├── vercel.json             # backend-only Vercel project config
│   └── .env.example
│
├── frontend/                   # React + Vite web client
│   ├── src/
│   │   ├── api/                # axios instance + JWT refresh interceptor
│   │   ├── components/         # Navbar, Hero, ChatWidget, AdminLayout, …
│   │   ├── context/            # Auth + Theme providers
│   │   ├── hooks/              # useSiteContent, useScrollToHash, …
│   │   ├── pages/              # public pages
│   │   │   └── admin/          # 17 dashboard screens
│   │   └── index.css           # design tokens (single source of truth)
│   ├── vercel.json
│   └── .env.example
│
├── mobile/                     # Expo / React Native app (see mobile/README.md)
├── start-local.ps1             # one command to run both servers locally
├── vercel.json                 # root (frontend-only) Vercel config
├── render.yaml                 # one-click Render blueprint
└── DEPLOYMENT.md               # production deployment walkthrough
```

---

## ⚡ Quick Start (Local)

### Prerequisites

- **Python 3.10+**
- **Node.js 18+** and npm
- (Optional) Android Studio / a device for the mobile app

### 1. Clone

```powershell
git clone https://github.com/keshkumar-tech/my-portfolio.git
cd my-portfolio
```

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

Copy-Item .env.example .env      # then edit if needed — works as-is for local dev
python manage.py migrate
python manage.py seed_data       # optional: demo profile, projects, skills, FAQs
python manage.py runserver 127.0.0.1:8000
```

The API is now at **http://127.0.0.1:8000/api/** and Django admin at
**http://127.0.0.1:8000/admin/**.

> `seed_data` creates a local superuser — see the command output for the
> credentials. Change the password before any real deployment.

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. No `.env` is required locally — the client
defaults to `http://127.0.0.1:8000/api`.

### 4. Or start everything with one command

```powershell
.\start-local.ps1          # starts Django + Vite, waits until both answer
.\start-local.ps1 -Stop    # stops both
```

---

## 🔐 Environment Variables

### `backend/.env`

| Variable                                       | Required | Description                                                        |
| ---------------------------------------------- | -------- | ------------------------------------------------------------------ |
| `SECRET_KEY`                                   | prod     | Long random Django secret                                          |
| `DEBUG`                                        | prod     | `False` in production, `True` locally                              |
| `ALLOWED_HOSTS`                                | prod     | Comma-separated, e.g. `.vercel.app`                                |
| `DATABASE_URL`                                 | prod     | Postgres/MySQL URL (Neon, Supabase, Render…). Unset → local SQLite |
| `CORS_ALLOWED_ORIGINS`                         | prod     | Comma-separated frontend origins                                   |
| `CSRF_TRUSTED_ORIGINS`                         | prod     | Comma-separated trusted origins                                    |
| `OPENROUTER_API_KEY`                           | optional | Enables the AI chat widget                                         |
| `OPENROUTER_MODELS`                            | optional | Space/comma-separated fallback chain                               |
| `WHATSAPP_NUMBER`, `WHATSAPP_CALLMEBOT_APIKEY` | optional | WhatsApp mirroring of the contact form                             |

### `frontend/.env`

| Variable       | Description                                                                |
| -------------- | -------------------------------------------------------------------------- |
| `VITE_API_URL` | API base URL ending in `/api`. Leave **unset** for same-origin deployments |

> ⚠️ `.env` files are git-ignored. Only `.env.example` is committed — **never
> commit real secrets.**

### `mobile/.env`

| Variable              | Description                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL` | e.g. `http://localhost:8000/api` (USB), `http://10.0.2.2:8000/api` (emulator), or your LAN IP |

---

## 🧩 Data Model (at a glance)

| Model                                                       | Purpose                                                    |
| ----------------------------------------------------------- | ---------------------------------------------------------- |
| `Profile`                                                   | Owner info + role (`admin` / `viewer`), socials, avatar    |
| `Project`, `ProjectFolder`, `ProjectFile`                   | Projects + their browsable/editable source tree            |
| `Skill`, `Experience`, `Education`, `Certificate`, `Resume` | Résumé-side content                                        |
| `SocialLink`, `FAQ`, `SiteContent`                          | Editable UI blocks (key/value per page)                    |
| `NoteFolder`, `Note`                                        | Private, hierarchical knowledge base with file attachments |
| `PersonalDocument`                                          | Admin-only sensitive documents                             |
| `ContactMessage`                                            | Contact form submissions + WhatsApp delivery status        |
| `ActivityLog`                                               | Audit trail powering the dashboard feed                    |
| `OTP`                                                       | Forgot-password one-time codes                             |

---

## 🔌 API Overview

All resources are exposed under `/api/`.

| Endpoint                            | Method     | Auth                        | Description                           |
| ----------------------------------- | ---------- | --------------------------- | ------------------------------------- |
| `/api/auth/login/`                  | POST       | —                           | Email + password → JWT pair           |
| `/api/auth/refresh/`                | POST       | —                           | Refresh access token                  |
| `/api/auth/me/`                     | GET        | ✅                          | Current user + profile                |
| `/api/auth/forgot-password/`        | POST       | —                           | Send OTP by email                     |
| `/api/auth/reset-password/`         | POST       | —                           | Verify OTP + set new password         |
| `/api/auth/change-password/`        | POST       | ✅                          | Change password                       |
| `/api/chat/`                        | POST       | —                           | AI assistant (grounded, multilingual) |
| `/api/contact/`                     | POST       | —                           | Store message + WhatsApp mirror       |
| `/api/dashboard/stats/`             | GET        | ✅                          | KPIs for the dashboard                |
| `/api/team/`                        | GET / POST | ✅ admin                    | List / create team accounts           |
| `/api/projects/`, `/api/skills/`, … | CRUD       | read: public · write: admin | Standard DRF viewsets                 |

**Permission rule:** every viewsets inherits `BaseAdminViewSet` → **public GET**,
**authenticated + admin-role writes**. A `viewer` gets `403` on any write, from
either client.

---

## 📱 Mobile App

See **[`mobile/README.md`](mobile/README.md)** for the full feature-parity map,
architecture and build instructions. Short version:

```powershell
cd mobile
npm install
npm start                 # Expo dev server
npm run android           # build & launch on a connected device
npm run apk               # release APK (android\app\build\outputs\apk\release)
```

---

## 🌍 Deployment

The recommended setup is **two Vercel projects** from the same repo:

1. **Backend** — Root Directory `backend/`, env vars from `backend/.env.example`.
   Verify `https://<backend>/api/profile/` returns **JSON**, not HTML.
2. **Frontend** — Root Directory `frontend/`, set `VITE_API_URL=https://<backend>/api`
   and **redeploy** (Vite inlines env vars at build time).

Full walkthrough, including the `services` → separate-projects fix and the
WhiteNoise/static-files gotchas: **[`DEPLOYMENT.md`](DEPLOYMENT.md)**.
A Render alternative lives in **[`render.yaml`](render.yaml)**.

> **Media note:** Vercel's filesystem is ephemeral, so images/PDFs uploaded
> through the running site do not survive a redeploy. Text data is unaffected.
> Move `FileSystemStorage` to S3/R2 for durable uploads.

---

## 🔒 Security

- JWT access/refresh with short-lived access tokens and automatic refresh
- Server-side role enforcement — the UI never decides permissions
- `PersonalDocument` is locked down end-to-end (viewers cannot read it)
- CORS/CSRF locked to explicit origins in production
- Secure cookies + `SECURE_PROXY_SSL_HEADER` behind the Vercel proxy
- Secrets only via environment variables; `.env*` git-ignored
- Android tokens stored in the Keystore, cleartext traffic restricted to dev hosts

---

## 📜 License

This project is shared for **learning and portfolio reference**. The personal
content, branding and photography belong to the author — please don't redeploy
it as your own portfolio. A license file can be added if you want to permit
reuse.

---

<div align="center">

**Built by [Kesh Kumar](https://github.com/keshkumar-tech)**

If this project helped you, a ⭐ on the repo is appreciated!

</div>
