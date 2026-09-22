# 🚀 Deployment — why the live site showed "Hi, I'm Your Name"

## The problem (confirmed)

The live site returned the **frontend HTML** for API calls:

```
GET /api/profile/   -> 200 OK, <!DOCTYPE html>   (should be JSON)
GET /admin/         -> 200 OK, <!DOCTYPE html>   (should be Django admin)
```

**Cause:** the old root `vercel.json` used the `"services"` key. That is a
Vercel _preview_ feature and was silently ignored, so only the frontend was
built. Every rewrite targeting `{"service": "backend"}` fell through to the
frontend, and the Django app was never deployed.

**Your Neon data was never the problem** — it is loaded and healthy:

| Model       | Rows |     | Model         | Rows   |
| ----------- | ---- | --- | ------------- | ------ |
| Profile     | 4    |     | ProjectFolder | 34     |
| Project     | 11   |     | ProjectFile   | 114    |
| Skill       | 21   |     | NoteFolder    | 9,053  |
| FAQ         | 10   |     | Note          | 40,023 |
| Experience  | 2    |     | SiteContent   | 23     |
| Certificate | 1    |     | User          | 4      |

## The fix — two separate Vercel projects

### Project 1: backend (the API)

1. <https://vercel.com/new> → import this repo.
2. **Root Directory** → `backend`
3. **Framework Preset** → `Other`
4. Add these **Environment Variables** (Production + Preview + Development):

| Key                    | Value                                                                 |
| ---------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`         | the Neon pooled connection string                                     |
| `SECRET_KEY`           | `h9HPXl18pU2t1GrMHkUt7WFRL-gXujy7zrws-AqDiG5UY8A8zk3d5lUlgQbixGUtt5k` |
| `DEBUG`                | `False`                                                               |
| `ALLOWED_HOSTS`        | `.vercel.app`                                                         |
| `CORS_ALLOWED_ORIGINS` | `https://my-portfolio-51mz8b5rx-keshkumar-tech.vercel.app`            |
| `CSRF_TRUSTED_ORIGINS` | same as above                                                         |

5. **Deploy**. Note the URL, e.g. `https://my-portfolio-api.vercel.app`.

Verify with a browser:
`https://<backend-url>/api/profile/` → must return **JSON**, not HTML.

### Project 2: frontend (the React app)

The existing frontend project only needs one change:

1. **Settings → Environment Variables** → add:
   `VITE_API_URL` = `https://<backend-url>/api`
2. **Redeploy** — Vite inlines env vars at _build_ time, so a redeploy is
   required; editing the variable alone changes nothing.

## Files that changed for this fix

| File                    | Purpose                                           |
| ----------------------- | ------------------------------------------------- |
| `vercel.json`           | root — frontend-only config (removed `services`)  |
| `backend/vercel.json`   | backend project config + migrate on build         |
| `backend/api/index.py`  | Vercel Python entry point (`app`)                 |
| `backend/.vercelignore` | keeps the 12 MB fixture and venv out of the build |
| `frontend/vercel.json`  | standalone frontend config                        |

## Follow-ups

- **Rotate the Neon password.** It was pasted into a chat, so treat it as
  public: Neon dashboard → Roles → reset, then update `.env` _and_ Vercel.
- **Uploaded media does not persist** on Vercel (ephemeral filesystem;
  `FileSystemStorage` is in use). Text data is fine — only images/PDFs uploaded
  through the running site would vanish on redeploy. Move to S3/R2-compatible
  storage later if that matters.
