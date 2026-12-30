# Al-Shifa School Management System — Django + PostgreSQL (multi-tenant SaaS)

## Overview
A school system (students, classes, attendance, fees, exams, results, library, transport, hostel,
payroll and more — 33 modules) with a Django JSON API and the same front-end design as before.
Every table carries `tenant_id`; every request filters by the logged-in user's tenant.
Protected registers (fee challans, fee payments, expenses, payroll, subscriptions, subscription
payments, audit log) are never hard-deleted — only Cancel/Reverse with who, when and why.

## Tech
- Django (session auth, CSRF, password hashing, login rate limit)
- PostgreSQL via `DATABASE_URL` (SQLite fallback for local practice)
- Front end: plain HTML/CSS/JS calling the API with `fetch` (no page reloads)

## Folder structure
- `school/` — settings, urls, wsgi
- `core/` — models, generic JSON API (`core/api.py`), seed command, tests
- `index.html`, `js/` — the front end (works standalone with demo data when Django is off)

## Setup (local)
1. `python -m venv venv && venv\Scripts\activate` (Windows) or `source venv/bin/activate`
2. `pip install -r requirements.txt`
3. Set environment variables:
   - `SECRET_KEY` (any long random string)
   - `DATABASE_URL=postgres://user:pass@localhost:5432/school`
   - `DJANGO_DEBUG=1` (local only)
4. `python manage.py makemigrations core` — generates the migration for all 33 models
5. `python manage.py migrate`
6. `python manage.py seed_demo` — demo school. Logins:
   - Admin: `admin@demoschool.pk` / `Demo12345!`
   - Teacher: `teacher@demoschool.pk` / `Demo12345!`
7. `python manage.py runserver` and open `http://127.0.0.1:8000/index.html`
   (the front end detects the API and switches from demo data to live data)

## API (all JSON, session-authenticated, CSRF-protected)
- `POST /api/auth/login/` `{username,password}` — rate limited (5 fails → 5 min lock)
- `POST /api/auth/signup/` `{school,admin,email,password}` — creates tenant + 30-day trial
- `GET/POST /api/<module>/` — list (q, page, perPage, sort, filters) / create
- `GET/PUT/DELETE /api/<module>/<id>/` — detail / update / delete (blocked for protected modules)
- `POST /api/<module>/<id>/cancel|reverse/` `{reason}` — protected registers
- `POST /api/superadmin/subpayments/<id>/approve|reject/` — super admin only
- `GET /api/dashboard/` — KPIs computed from real data

Module keys: students, parents, admissions, classes, subjects, teachers, timetable, attendance,
staffAttendance, homework, exams, marks, feeStructures, feeChallans, feePayments, scholarships,
library, transport, hostel, certificates, events, expenses, payroll, users, branches, settings,
notifications, auditLog (read-only), messages, tenants, plans, subscriptions, subPayments.

## Tests
`python manage.py test core` — covers CRUD, role permissions, tenant isolation, the
"challan becomes Paid only on approved payment" rule, mark range validation, and audit-log read-only.

## Go-live steps
1. Set real `SECRET_KEY`, `DATABASE_URL` (PostgreSQL), leave `DJANGO_DEBUG` unset (DEBUG off).
2. `python manage.py migrate && python manage.py collectstatic`
3. Run with Gunicorn: `gunicorn school.wsgi:application --bind 0.0.0.0:8000 --workers 3`
4. Nginx in front (serve static, proxy to Gunicorn), HTTPS with Let's Encrypt (certbot).
5. Daily PostgreSQL backups: `pg_dump school | gzip > /backups/school-$(date +%F).sql.gz` in a cron job.
6. Payment providers (JazzCash/EasyPaisa/card): only mark payments paid on the provider's verified
   callback or super-admin approval — never on user input.