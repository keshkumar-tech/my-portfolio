# Portfolio Frontend (React + Vite + Tailwind CSS v4)

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Opens at **http://localhost:5173**

Make sure the backend is also running at **http://127.0.0.1:8000** (see
`backend/README.md`) — the frontend calls it directly for all data.

## Login (Admin Dashboard)

Click **Login** in the navbar, or go to `/login`:
- Email: `skeshkumar918@gmail.com`
- Password: `Admin@123`

## Build for production

```bash
npm run build
npm run preview   # preview the production build locally
```

Output goes to `dist/`.

## Structure

```
src/
  api/axios.js          -> API client (JWT auto-attach + refresh)
  context/AuthContext.jsx
  components/            -> Navbar, Footer, Hero, Reveal, AdminLayout, Pagination...
  pages/                 -> Home, About, Contact, Skills, Experience, Projects,
                             Achievements, Login, ForgotPassword
  pages/admin/            -> Dashboard, ProjectsList, AllFiles, CodeViewer,
                             AllLinks, Certificates, ResumeManager, Notes,
                             ProfileSettings, FrontendContent
```

## Notes / What's simplified vs. the original spec

- The in-browser **Code Viewer** is a lightweight file-explorer + plain-text
  editor (not a full Monaco/VS-Code editor). It fully supports create, view,
  edit and save of project files via the backend API.
- The **Contact form** is wired up in the UI but doesn't send real emails yet
  — connect it to an email API/service or a backend endpoint of your choice.
- If you change the backend URL/port, update `API_BASE` in `src/api/axios.js`.
