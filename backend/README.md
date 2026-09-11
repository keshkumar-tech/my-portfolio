# Portfolio Backend (Django + DRF)

## Quick Start (SQLite — runs immediately, no setup needed)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data      # creates admin user + sample content
python manage.py runserver
```

Backend runs at **http://127.0.0.1:8000**
Django admin: **http://127.0.0.1:8000/admin**

### Login credentials (created by seed_data)
- Email: `skeshkumar918@gmail.com`
- Password: `Admin@123`

## Switching to MySQL (matches database/schema.sql)

1. Open MySQL Workbench → File → Run SQL Script → select `database/schema.sql`
   (this creates the `portfolio_db` database).
2. In `config/settings.py`:
   - Comment out the SQLite `DATABASES` block
   - Uncomment the MySQL `DATABASES` block and the two `pymysql` lines above it
   - Update `USER` / `PASSWORD` to match your MySQL credentials
3. Run:
   ```bash
   python manage.py migrate
   python manage.py seed_data
   python manage.py runserver
   ```

## Forgot Password (email OTP)

By default, emails print to your terminal (console backend) so you can test the
flow without any setup — the verification code will appear in the terminal
running `runserver`. To send real emails, edit `EMAIL_BACKEND` in
`config/settings.py` to `django.core.mail.backends.smtp.EmailBackend` and add
your SMTP host/user/password settings.

## API Overview

All endpoints are under `/api/`:
- `POST /api/auth/login/` — email + password → JWT tokens
- `POST /api/auth/forgot-password/` — sends OTP to email
- `POST /api/auth/reset-password/` — email + code + new_password
- `GET/POST/PATCH/DELETE /api/projects/`, `/api/certificates/`, `/api/resumes/`,
  `/api/notes/`, `/api/note-folders/`, `/api/links/`, `/api/experience/`,
  `/api/skills/`, `/api/site-content/`, `/api/profile/`
- `GET /api/project-folders/?project=<id>` / `GET /api/project-files/?project=<id>`
- `POST /api/projects/<id>/extract_zip/` — extracts the project's uploaded ZIP
  into folder/file records (any file type, nested folders included) for the
  Code Viewer. The frontend calls this automatically right after a ZIP upload;
  it can also be re-run any time from the Code Viewer's "Extract / Re-sync ZIP"
  button (useful if you replace the ZIP with a newer version).
- `GET /api/dashboard/stats/` — dashboard overview numbers

Read (GET) requests are public (so the portfolio site can display content).
Write requests (POST/PATCH/DELETE) require a valid JWT (admin login).

## Notes
- Uploaded files (project zips, certificate images, resumes) are stored in
  `media/` and served at `/media/...` while `DEBUG = True`.
- The provided resume (`Kesh_Resume.pdf`) and its content (skills, experience,
  projects, links) are already pre-loaded via `seed_data`.
