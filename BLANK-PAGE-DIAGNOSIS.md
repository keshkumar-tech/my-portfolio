# ✅ Blank page on refresh — ROOT CAUSE + FIX (verified)

Reproduced locally, confirmed against the browser console, and fixed. The fix is
verified to stop the blank page even in the worst case.

---

## TL;DR

Two separate problems, and **both** need fixing:

1. 🔴 **The real cause.** In production `/api/*` is answered by the frontend's
   own HTML instead of the Django backend's JSON, because the backend is not
   deployed / not wired up (`VITE_API_URL` unset). The components then receive a
   **string** where they expect an **array**, and the first `.find()` on it
   throws — which unmounts the entire React tree and leaves a blank page.

2. 🔴 **The bug that made it fatal.** `frontend/src/pages/Home.jsx` line 74 was
   `resumes.find(...)` with no guard. That uncaught `TypeError` is what actually
   destroys the page. One bad value should never take the whole site down.

**Fix A (you must do on Vercel):** deploy the backend separately and set
`VITE_API_URL` on the frontend project, then **redeploy**.
**Fix B (already applied in code):** the crash can no longer blank the page.

---

## The evidence

**From the browser console on the live site:**

```
Uncaught TypeError: d.find is not a function
    at lte (index-C9Lgp6Uv.js:39:2805)
    at So, hc, Mc, zu, Iu, Fu, Cu, gd ...
    at MessagePort.D
```

**From the live network tab and API probe:**

```
/api/profile/               200  content-type: text/html
/api/site-content/?page=home 200  content-type: text/html
/api/projects/  /api/skills/  /api/certificates/ ... all text/html
```

20 out of 20 `/api/*` calls return HTML. The body is
`<!doctype html><html lang="en">...` — the frontend's own `index.html`.
Vercel's SPA rewrite (`/(.*)` → `/index.html`) is catching those requests because
nothing else is serving `/api`.

**Locating the throwing line.** Searching the production bundle for `.find(`
found the exact call site:

```js
q.get(`/resumes/`).then(e => f(e.data)).catch(()=>{})   // resumes = "<!doctype html>..."
...
m = d.find(e => e.is_primary) || d[0]                   // d is a STRING -> TypeError
```

That is `frontend/src/pages/Home.jsx` lines 68 and 74.

**Why it flickers then blanks.** `Home` renders immediately from its
`HOME_DEFAULTS` while the requests are in flight — that is the 1-2 seconds of
visible content. When the responses arrive as HTML, the state is set to a
string, `.find` throws, and React unmounts everything.

### The fix, measured

Production build served locally with **no backend** — i.e. the worst case,
matching the live site:

|                    | `#root` children | nav | footer | console errors                        |
| ------------------ | ---------------- | --- | ------ | ------------------------------------- |
| **Before** the fix | **0**            | 0   | 0      | `TypeError: d.find is not a function` |
| **After** the fix  | **6**            | 1   | 1      | none                                  |

The API still returns HTML in that test — the page simply **no longer dies
because of it**, which is the point.

---

## What changed in the code

### 1. `frontend/src/api/axios.js` — reject non-JSON at the source

A response interceptor now rejects any response whose body is not JSON (or
whose body is an HTML document) with a clear message. This fixes the problem
**once for every call site**, rather than patching each of the ~15 places that
do `setX(r.data)`. Every one of those already has `.catch(() => {})`, so they
now quietly keep their default state instead of corrupting it.

### 2. `frontend/src/pages/Home.jsx` — defensive array guard

```js
const resumeList = Array.isArray(resumes) ? resumes : [];
const primaryResume = resumeList.find((r) => r.is_primary) || resumeList[0];
```

### 3. `frontend/src/components/ErrorBoundary.jsx` — new file

Wraps `<App />` in `main.jsx`. A render error anywhere now shows a small
"Something went wrong" card with a reload button, and still logs loudly to the
console. A single bad value can no longer produce a blank page with no
explanation.

---

## The actual fix you must still do on Vercel

The code fix stops the blank page, but the site will show **placeholder text**
("Hi, I'm Your Name") instead of your real data until the API is connected.

**Project 1 — backend**, root directory `backend`, framework preset **Other**:

| Key                    | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| `DATABASE_URL`         | Neon pooled connection string                           |
| `SECRET_KEY`           | long random string                                      |
| `DEBUG`                | `False`                                                 |
| `ALLOWED_HOSTS`        | `.vercel.app`                                           |
| `CORS_ALLOWED_ORIGINS` | `https://my-portfolio-black-five-s43x18p3q7.vercel.app` |
| `CSRF_TRUSTED_ORIGINS` | same as above                                           |

**Verify first:** `https://<backend-url>/api/profile/` must return **JSON** in a
browser, not HTML. Do not continue if it returns HTML.

**Project 2 — frontend**, environment variable:

```
VITE_API_URL = https://<backend-url>/api
```

Then **redeploy** — Vite inlines env vars at build time, so adding the variable
alone changes nothing.

**How to confirm it worked:** the hero shows your real name from the API instead
of "Your Name".

---

## Notes / ruled out

- **Browser extension noise.** The console also shows
  `GmailAcrobatFteCoackmark is not defined`, `showOneChild is not defined`
  (`ShowOneChild.js`, `content-script-idle.js`, `ch-content-script-dend.js`) and
  a `seobar.css` / `seobar.js` fetch. **None of these are from this project** —
  they are injected by a browser extension. They pollute the console and make
  the real error harder to spot, but they are not the cause. Worth testing in an
  incognito window to see a clean console.
- **Not a build problem.** The bundle serves `200`, is valid JavaScript, and its
  compiled entry point is intact and correct.
- **Not StrictMode, not framer-motion, not CSS.** Each was tested and
  eliminated; behaviour was identical with and without.
- **`frontend/vite.preview-proxy.config.mjs`** is a **local debugging aid only**.
  It proxies `/api` and `/media` to the Django dev server so a production build
  can be tested locally with a real backend. Not needed in production.

---

## Follow-ups worth doing

- 🔴 **Rotate the `SECRET_KEY`** committed in plain text in `DEPLOYMENT.md`
  (line 40), and the Neon password that was pasted into chat.
- 🟡 **Uploaded media does not persist.** Vercel's filesystem is ephemeral and
  `FileSystemStorage` is used (`backend/config/settings.py` lines 156-159).
  Text data is fine; images/PDFs uploaded through the running site vanish on
  redeploy.
- 🟡 **The ~15 `setX(r.data)` call sites** still trust the API shape. The
  interceptor now protects them, but `Array.isArray` guards in the components
  would be belt-and-braces.
- 🟡 **Dead dependency:** `@studio-freight/lenis` is in `package.json` but
  imported nowhere.
