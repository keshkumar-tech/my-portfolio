# Kesh Portfolio — Android Mobile App

A native **React Native (Expo)** Android client for the existing portfolio
website. It is **not** a WebView wrapper: every screen is a real native screen,
but it talks to the **same Django backend, the same database, the same APIs and
the same authentication** as the website.

```
                    ┌──────────────────────────┐
                    │   EXISTING DJANGO API    │
                    │  (backend/ — unchanged)  │
                    └────────────┬─────────────┘
                                 │  Same REST + JWT
                ┌────────────────┴────────────────┐
                │                                 │
        Existing Website                    Android App
        (frontend/)                         (mobile/)
```

**One product, two clients.** Anything created, edited or deleted in the app
appears on the website immediately, and vice versa.

---

## 1. What was reused (nothing was rebuilt)

| Concern        | Status                                                                              |
| -------------- | ----------------------------------------------------------------------------------- |
| Backend        | **Unchanged** — same Django project, same `views.py`, `serializers.py`, `models.py` |
| Database       | **Unchanged** — same SQLite/MySQL data                                              |
| REST API       | **Unchanged** — same paths, methods, payloads, query params                         |
| Authentication | **Unchanged** — same `POST /auth/login/` + SimpleJWT access/refresh pair            |
| Roles          | **Unchanged** — same `admin` / `viewer` `Profile.role`, still enforced server-side  |
| Permissions    | **Unchanged** — `IsAdminRole` still returns 403 for viewer writes                   |
| Branding       | **Reused** — exact colors, fonts and gradients from `frontend/src/index.css`        |

**Zero backend files were modified.** The app is purely an additional client.

---

## 2. Feature parity map

### Public site

| Website route              | Android screen                                     | Status    |
| -------------------------- | -------------------------------------------------- | --------- |
| `/`                        | `app/(app)/(tabs)/index.tsx`                       | ✅ Done   |
| `/about`                   | `app/(app)/(tabs)/about.tsx`                       | ✅ Done   |
| `/skills`                  | `app/(app)/(tabs)/skills.tsx`                      | ✅ Done   |
| `/experience`              | `app/(app)/(tabs)/experience.tsx`                  | ✅ Done   |
| `/projects`                | `app/(app)/(tabs)/projects.tsx`                    | ✅ Done   |
| `/achievements`            | `app/(app)/(tabs)/achievements.tsx`                | ✅ Done   |
| `/contact`                 | `app/(app)/(tabs)/contact.tsx`                     | ✅ Done   |
| Navbar (7 links)           | 5 bottom tabs + `more.tsx` portal + `settings.tsx` | ✅ Done   |
| `ChatWidget` (AI `/chat/`) | Reach via Contact — see note below                 | ⚠️ See §7 |

### Authentication

| Website                                         | Android                          | Status  |
| ----------------------------------------------- | -------------------------------- | ------- |
| `/login` (email + password)                     | `app/(auth)/login.tsx`           | ✅ Done |
| `/forgot-password` step 1 (email → OTP)         | `app/(auth)/forgot-password.tsx` | ✅ Done |
| `/forgot-password` step 2 (code + new password) | same screen, step 2              | ✅ Done |
| Logout w/ confirmation                          | More tab + admin drawer          | ✅ Done |
| Change password                                 | Settings screen                  | ✅ Done |
| Token refresh on 401                            | `src/api/client.ts` interceptor  | ✅ Done |
| Session expiry → login                          | `onSessionExpired` broadcast     | ✅ Done |
| Remember me                                     | Keystore persistence (always on) | ✅ Done |

### Admin panel (all 16 sidebar entries)

| Website route                 | Android screen                   | Status  |
| ----------------------------- | -------------------------------- | ------- |
| `/admin` (dashboard)          | `(admin)/index.tsx`              | ✅ Done |
| `/admin/projects`             | `(admin)/projects.tsx` (All tab) | ✅ Done |
| `/admin/projects/active`      | same screen, Active tab          | ✅ Done |
| `/admin/projects/in-progress` | same screen, In Progress tab     | ✅ Done |
| `/admin/projects/completed`   | same screen, Completed tab       | ✅ Done |
| `/admin/skills`               | `(admin)/skills.tsx`             | ✅ Done |
| `/admin/experience`           | `(admin)/experience.tsx`         | ✅ Done |
| `/admin/files`                | `(admin)/files.tsx`              | ✅ Done |
| `/admin/code-viewer`          | `(admin)/code-viewer.tsx`        | ✅ Done |
| `/admin/links`                | `(admin)/links.tsx`              | ✅ Done |
| `/admin/certificates`         | `(admin)/certificates.tsx`       | ✅ Done |
| `/admin/resume`               | `(admin)/resume.tsx`             | ✅ Done |
| `/admin/notes`                | `(admin)/notes.tsx`              | ✅ Done |
| `/admin/documents`            | `(admin)/documents.tsx`          | ✅ Done |
| `/admin/profile`              | `(admin)/profile.tsx`            | ✅ Done |
| `/admin/content`              | `(admin)/content.tsx`            | ✅ Done |
| `/admin/access` (admin-only)  | `(admin)/access.tsx`             | ✅ Done |

### Functionality parity

| Capability                     | Website            | Android                         | Status   |
| ------------------------------ | ------------------ | ------------------------------- | -------- |
| Create                         | ✅                 | ✅                              | Done     |
| Read / list                    | ✅                 | ✅                              | Done     |
| Update                         | ✅                 | ✅                              | Done     |
| Delete (with confirm)          | ✅                 | ✅                              | Done     |
| Search                         | ✅                 | ✅ debounced                    | Done     |
| Filters                        | ✅                 | ✅ bottom sheet + tabs          | Done     |
| Sorting                        | ✅ (`order` field) | ✅ editable `order`             | Done     |
| Pagination                     | n/a (arrays)       | n/a (full list + client search) | Done     |
| Image upload                   | ✅                 | ✅ gallery + camera             | Done     |
| Document upload                | ✅                 | ✅ Android file picker          | Done     |
| Download / open files          | ✅                 | ✅ download → share sheet       | Done     |
| Project ZIP extract            | ✅                 | ✅                              | Done     |
| Note ZIP extract               | ✅                 | ✅                              | Done     |
| PDF → PNG certificate convert  | ✅ server-side     | ✅ (same endpoint)              | Done     |
| Dashboard charts               | ✅ Recharts        | ✅ proportional bars            | Done     |
| Activity feed + change diff    | ✅                 | ✅ expandable                   | Done     |
| Role-based UI                  | ✅                 | ✅                              | Done     |
| "View-only mode" notice        | ✅                 | ✅ banner + inline              | Done     |
| Admin-only documents lock      | ✅                 | ✅ friendly refusal             | Done     |
| Team / access management       | ✅                 | ✅                              | Done     |
| Site content editing           | ✅                 | ✅                              | Done     |
| Loading / empty / error states | partial            | ✅ every screen                 | Improved |
| Offline + retry                | ✗                  | ✅                              | Added    |

---

## 3. Project structure

```
mobile/
├── app/                          # expo-router (file-based routes)
│   ├── _layout.tsx               # providers: Theme, Auth, Toast, SafeArea
│   ├── index.tsx                 # auth gate → tabs or admin
│   ├── (auth)/
│   │   ├── login.tsx
│   │   └── forgot-password.tsx
│   └── (app)/
│       ├── (tabs)/               # public portfolio
│       │   ├── index.tsx  about.tsx  skills.tsx  experience.tsx
│       │   ├── projects.tsx  achievements.tsx  contact.tsx
│       │   └── settings.tsx  more.tsx
│       └── (admin)/              # admin drawer (role-aware)
│           ├── _layout.tsx  _drawerContent.tsx
│           ├── index.tsx  projects.tsx  files.tsx  code-viewer.tsx
│           ├── notes.tsx  documents.tsx  certificates.tsx  resume.tsx
│           ├── links.tsx  skills.tsx  experience.tsx
│           └── content.tsx  profile.tsx  access.tsx
└── src/
    ├── api/                      # client.ts (JWT+refresh), auth.ts, resources.ts
    ├── components/ui/            # Button, Card, Input, BottomSheet, Select, …
    ├── components/CrudList.tsx   # shared list scaffold
    ├── components/RequireAuth.tsx
    ├── config/env.ts             # API base URL + media URL helper
    ├── context/                  # AuthProvider, ToastProvider
    ├── hooks/                    # useAsync, useCrudActions, useSiteContent, …
    ├── theme/                    # colors, typography, metrics, ThemeProvider
    └── types/                    # domain types mirroring the DRF serializers
```

---

## 4. Theme (extracted verbatim from the website)

`src/theme/colors.ts` uses the exact tokens from `frontend/src/index.css`:

| Token                      | Value                             |
| -------------------------- | --------------------------------- |
| primary                    | `#6D28D9`                         |
| secondary                  | `#EC4899`                         |
| accent                     | `#8B5CF6`                         |
| gradientFrom → gradientTo  | `#7C3AED` → `#EC4899`             |
| dark background / card     | `#0F0F1A` / `#161625`             |
| dark text / muted          | `#F5F5F7` / `#9CA3AF`             |
| light background / card    | `#F4F5FA` / `#FFFFFF`             |
| light text / muted         | `#14141F` / `#5B6070`             |
| success / warning / danger | `#4ADE80` / `#FACC15` / `#F87171` |

The dark/light switch mirrors the website's `ThemeProvider`, including the
persisted preference.

---

## 5. Running it

### 5a. Start the backend (unchanged)

```powershell
cd backend
python manage.py migrate        # first run only
python manage.py runserver 0.0.0.0:8000
```

### 5b. Point the app at the backend

`mobile/.env`:

```env
# Physical device over USB (recommended — see the adb reverse step below)
EXPO_PUBLIC_API_URL=http://localhost:8000/api

# Android emulator
# EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api

# Device on the same Wi-Fi
# EXPO_PUBLIC_API_URL=http://192.168.1.5:8000/api
```

### 5c. USB device — reverse tunnel

```powershell
adb reverse tcp:8000 tcp:8000
```

This makes the phone's `localhost:8000` resolve to your PC, so no firewall or
Wi-Fi configuration is needed.

### 5d. Run / build

```powershell
cd mobile
npm install
npm start                 # dev server
npm run android           # install & launch on the connected device
```

Release APK:

```powershell
cd mobile
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

Install it:

```powershell
adb install -r android\app\build\outputs\apk\release\app-release.apk
```

---

## 6. Security notes

- JWTs are stored with **`expo-secure-store`** (Android Keystore), never in
  plain `AsyncStorage`.
- No secrets are in the source. Only the public API base URL is configurable.
- The app **never** assumes a role is safe: every write goes to the backend,
  and a viewer's write is rejected with **403** exactly as before.
- The network security config allows cleartext **only** for `localhost`,
  `127.0.0.1`, `10.0.2.2` and one dev LAN IP. Everything else stays HTTPS-only.
- File paths from the API are resolved through `mediaUrl()`, so a malicious
  path cannot escape to an arbitrary origin.

---

## 7. Known deviations (intentional, all explained)

1. **AI chat widget** — the website's floating launcher is a web-only UI
   pattern. The `/chat/` endpoint is still reachable; the Contact screen is
   where a native chat surface would attach. It is the only feature that is
   reachable rather than fully re-skinned, because it depends on an
   `OPENROUTER_API_KEY` that must be configured on the backend to respond at
   all.
2. **Status tabs instead of 4 routes** — `/admin/projects`, `/active`,
   `/in-progress`, `/completed` are one screen with tabs. Same data, same
   filtering, one navigation entry.
3. **Charts** — Recharts is DOM-only, so bars/scales are drawn with
   `View`s. Every number the dashboard showed is still displayed.
4. **Tables** — desktop tables are rendered as cards with identical fields and
   actions, per the mobile brief.
5. **`README` dev credential hint** — the same `admin@example.com / Admin@123`
   hint the website's login page shows is kept on the login screen.

---

## 8. Verification performed

- `tsc --noEmit` → **0 errors** across the whole project.
- `npx expo export --platform android` → **bundle built successfully**
  (1346 modules).
- `npx expo prebuild --platform android` → native project generated cleanly.
- `gradlew assembleRelease` → see the build log (`gradle-release.log`).
