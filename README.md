# TaskFlow – Task Management System

A full-stack task manager with secure cookie-based authentication, per-user tasks,
a statistics dashboard, search/filter/sort/pagination, and a responsive light/dark UI.

**Stack:** React 18 + Vite, React Router, Axios · FastAPI, SQLAlchemy 2, Pydantic 2, SQLite · Argon2, JWT (HTTP-only cookie), CSRF protection

## Features
- Register, log in, log out; login persists across page refresh
- Create, view, edit, delete (with confirmation) tasks; mark completed/pending
- Priority (Low/Medium/High), status (To Do/In Progress/Completed), due date, description
- Search by title, filter by status and priority, sort by created/due date, pagination
- Dashboard: total/completed/pending/overdue, completion %, status donut chart, priority bars, recent tasks (all computed from the database)
- Responsive sidebar, loading/empty/error states, toast notifications, accessible forms, dark mode

## Project structure
```
task-management-system/
├── backend/
│   ├── main.py            # app, CORS, error handlers, router wiring
│   ├── config.py          # environment variables
│   ├── database.py        # engine, session, Base
│   ├── models.py          # User, Task tables (constraints + indexes)
│   ├── schemas.py         # Pydantic request/response models
│   ├── auth.py            # Argon2 hashing, JWT, cookies
│   ├── dependencies.py    # get_current_user (+ CSRF check)
│   ├── routers/           # auth.py, tasks.py, dashboard.py
│   ├── tests/             # pytest suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/{components,pages,layouts,services,hooks,utils,styles}
│   ├── package.json
│   └── .env.example
└── README.md
```

## Run it locally

Requirements: Python 3.11+, Node.js 20+.

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows PowerShell: venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env              # Windows: copy .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"   # paste the output as SECRET_KEY in .env
uvicorn main:app --reload
```
The API runs at http://localhost:8000. The SQLite file `tasks.db` is created automatically.

### Frontend
```bash
cd frontend
npm install
cp .env.example .env              # Windows: copy .env.example .env
npm run dev
```
Open http://localhost:5173.

## API documentation
FastAPI generates interactive docs while the backend runs:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

| Method | Endpoint | Purpose | Success |
|---|---|---|---|
| POST | /auth/register | Create account | 201 |
| POST | /auth/login | Log in (sets cookies, returns user + csrf_token) | 200 |
| GET | /auth/me | Current user (restores session) | 200 |
| POST | /auth/logout | Clear cookies | 204 |
| POST | /tasks | Create task | 201 |
| GET | /tasks | List tasks. Query: `search`, `status`, `priority`, `sort_by` (created_at\|due_date), `order` (asc\|desc), `page`, `page_size` | 200 |
| GET | /tasks/{id} | Task details | 200 |
| PUT | /tasks/{id} | Replace editable fields | 200 |
| PATCH | /tasks/{id}/status | Change status | 200 |
| DELETE | /tasks/{id} | Delete task | 204 |
| GET | /dashboard/stats | Statistics for the current user | 200 |

Errors use one shape: `{"detail": "message"}`; validation errors (422) add
`"errors": [{"field": "...", "message": "..."}]`. Codes used: 401 not logged in, 403 CSRF failure,
404 not found (also for other users' tasks), 409 duplicate email, 422 invalid data.

## Security design
- **Passwords:** hashed with Argon2id; plain-text passwords are never stored or logged.
- **Sessions:** JWT in an `HttpOnly` cookie, so JavaScript (and therefore XSS) cannot read it.
- **CSRF:** double-submit token. Login sets a readable `csrf_token` cookie and returns the same value in JSON; the frontend keeps it in memory and sends it as `X-CSRF-Token` on every POST/PUT/PATCH/DELETE. The server compares header and cookie. Cookies also use `SameSite`.
- **Ownership:** every task query filters by `user_id`; other users' tasks return 404.
- **Validation:** Pydantic schemas (length limits, enums, e-mail format, control-character rejection). SQLAlchemy uses bound parameters, so SQL injection is prevented; LIKE wildcards in search are escaped. React escapes output.
- **Secrets:** read from environment variables; the app refuses to start with a missing or weak `SECRET_KEY`. `.env` and `*.db` are git-ignored.
- **Timing:** login does a hash check even for unknown e-mails to avoid user enumeration.

Not included (good next steps): login rate limiting, e-mail verification, password reset, Alembic migrations.

## Tests
```bash
cd backend
pytest -v
```
Covers registration, Argon2 storage, duplicate/weak input, HttpOnly cookie, login/logout, token tampering,
CSRF enforcement, validation, **cross-user access (GET/PUT/PATCH/DELETE all 404)**, search/filter/sort/pagination
and per-user dashboard statistics.

## Git and GitHub
```bash
cd task-management-system
git init
git add .
git status                        # make sure .env and tasks.db are NOT listed
git commit -m "Initial commit: TaskFlow task management system"
git branch -M main
# create an empty repository on github.com (no README), then:
git remote add origin https://github.com/<your-username>/task-management-system.git
git push -u origin main
```

## Deployment

### Backend (e.g. Render)
1. New **Web Service** from your GitHub repo, root directory `backend`.
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Environment variables:
   - `SECRET_KEY` = a new long random value
   - `FRONTEND_ORIGIN` = your frontend URL, e.g. `https://taskflow.vercel.app` (no trailing slash)
   - `COOKIE_SECURE` = `true`
   - `COOKIE_SAMESITE` = `none` if frontend and API are on different sites (e.g. vercel.app + onrender.com), otherwise `lax`
   - `DATABASE_URL` = `sqlite:///./tasks.db` works for a demo, but free hosts wipe the disk on redeploy. Attach a persistent disk, or use a hosted PostgreSQL URL (`pip install psycopg2-binary` and use `postgresql+psycopg2://...`).

### Frontend (e.g. Vercel or Netlify)
1. Import the repo, root directory `frontend`, framework Vite.
2. Build command `npm run build`, output directory `dist`.
3. Environment variable `VITE_API_URL` = your backend URL (e.g. `https://taskflow-api.onrender.com`).
4. Add a rewrite so refreshing deep links like `/tasks` works. Vercel: `vercel.json` with `{"rewrites":[{"source":"/(.*)","destination":"/"}]}`. Netlify: a `public/_redirects` file containing `/* /index.html 200`.

Cross-site cookies are blocked by some browsers (notably Safari). For the most reliable setup put both apps under one parent domain (e.g. `app.example.com` and `api.example.com`) and use `COOKIE_SAMESITE=lax`.

## Resume bullets
- Built a full-stack task manager (React, Vite, FastAPI, SQLAlchemy, SQLite) with a REST API of 11 endpoints and an auto-generated OpenAPI spec.
- Implemented secure authentication: Argon2id password hashing, JWT in HTTP-only cookies, double-submit CSRF protection, strict CORS and secure cookie configuration.
- Enforced per-user data isolation on every query and verified it with automated pytest tests (authentication, CSRF, cross-user access).
- Designed a normalised relational schema with foreign keys, check constraints and composite indexes; implemented server-side search, filtering, sorting and pagination.
- Created a statistics dashboard (completion rate, overdue tasks, charts) computed from live database aggregates, with no hardcoded data.
- Designed a responsive, accessible SaaS-style UI with dark mode, reusable components, loading/empty/error states, toast notifications and confirmation dialogs.
- Separated concerns with a service layer, context providers and custom hooks on the frontend, and routers, schemas and dependency injection on the backend.
