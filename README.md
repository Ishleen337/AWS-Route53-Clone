# AWS Route 53 Clone

A full-stack, persistent functional clone of the **Amazon Route 53** Management Console built with **Next.js (TypeScript)**, **FastAPI**, and **SQLite**. Replicates the authentic AWS Sign-In, AWS Sign-Up (with OTP verification), AWS Management Console navigation, Hosted Zones lifecycle, and DNS Record workflows—plus all optional bonus features and responsive mobile/desktop support.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: FastAPI, Uvicorn, Pydantic v2, Python 3.12
- **Database**: SQLite (`PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`)

---

## Features & PDF Scope Coverage

### 1. Authentication & Session Persistence
- **AWS-Authentic Sign-In (`signin.aws.amazon.com` style)**:
  - **Root user** login (Email → Password) and **IAM user** login (Account ID `1234-5678-9012` → IAM username → Password), plus interactive `(not sure?)` help popover, `Provide feedback` modal, `Multi-session` toggle, and language selector.
- **AWS Sign-Up Flows**:
  - **Sign up for AWS (advanced)**: 5-step flow — Email & Account Name → Email OTP verification (`POST /api/auth/send-otp` & `/api/auth/verify-otp` via Gmail SMTP, Resend API, or simulated inbox fallback) → Password Creation → Contact Information → Account Plan selection (`Free` / `Paid`).
  - **Sign up for AWS (new)**: Builder ID flow + mocked **Google**, **GitHub**, **Apple**, and **Amazon** federated sign-in screens.
- **Session Persistence & Logout**:
  - PBKDF2-HMAC-SHA256 salted password hashes and bearer session tokens persisted in SQLite (`sessions` table) and validated on reload via `GET /api/auth/me`.

### 2. Hosted Zones Management (Full CRUD + SQLite)
- **View & Search**: Sortable Hosted Zones table with real-time search by domain name, Hosted Zone ID, or description, filter by **Public** / **Private** hosted zone type, and configurable pagination (`10` / `25` / `50`).
- **Create**: Public or Private hosted zones (with VPC ID, VPC Region, Description, and Tags). Automatically provisions 4 AWS-style authoritative `NS` servers (`ns-*.awsdns-*`) and default apex `NS` & `SOA` records.
- **Edit & Delete**: Update description, zone type, and VPC configuration; delete with AWS-style `"delete"` confirmation modal (cascades all records in SQLite).

### 3. DNS Records Management (Full CRUD + SQLite)
- **Supported Record Types & Validation**:

| Type | Purpose | Validation / Example |
|---|---|---|
| **`A`** | IPv4 address | Valid IPv4 per line (e.g. `54.239.28.85`) |
| **`AAAA`** | IPv6 address | Valid IPv6 per line (e.g. `2600:9000:2100:1a00::1`) |
| **`CNAME`** | Canonical hostname | Valid hostname; blocked at zone apex per DNS/Route 53 rules |
| **`TXT`** | Text / SPF / DKIM / DMARC | Auto-quoted if unquoted (e.g. `"v=spf1 ~all"`) |
| **`MX`** | Mail exchange | `<priority> <mail-server>` (e.g. `10 mail.example.com`) |
| **`NS`** | Name server delegation | Valid hostname(s) |
| **`PTR`** | Reverse DNS pointer | Valid canonical hostname |
| **`SRV`** | Service locator | `<priority> <weight> <port> <target>` (e.g. `10 5 5060 sip.example.com`) |
| **`CAA`** | Certification Authority Authorization | `<flag> <issue\|issuewild\|iodef> "<ca>"` (e.g. `0 issue "letsencrypt.org"`) |
| **`SOA`** | Start of Authority | Auto-created default apex record (`7` fields) |

- **Route 53 Capabilities**: Multi-value records, TTL quick presets (`60`, `300`, `3600`, `86400`, `172800`), Routing policies (`Simple`, `Weighted`, `Latency`, `Failover`, `Geolocation`, `Multivalue answer`), **Alias** target routing with AWS endpoint presets (`CloudFront`, `ALB`, `S3 Website`, `API Gateway`), search, type filter, sorting, pagination, and default apex `NS`/`SOA` delete protection.

### 4. Route 53 Experience & Responsive Design
- AWS Global Navigation Bar (Services dropdown, `[Ctrl+K]` / `[Alt+S]` quick navigation search, Notifications bell history, `Global` region indicator, Account menu).
- Collapsible Route 53 sidebar (auto-collapses to a slide-over drawer on mobile viewports `<768px`), breadcrumbs, Cloudscape Flashbar notifications, and responsive tables/modals.

### 5. Mocked Sections ("Coming Soon" Placeholders)
- **Dashboard** (`/dashboard`): Live SQLite summary metrics, record-type distribution chart, recent console activity feed, and preview links for mocked Route 53 sections.
- **Traffic Policies** (`/traffic-policies`) — Coming Soon placeholder
- **Health Checks** (`/health-checks`) — Coming Soon placeholder
- **Resolver** (`/resolver`) — Coming Soon placeholder
- **Profiles** (`/profiles`) — Coming Soon placeholder

### 6. Bonus Features (All 5 Implemented)
1. **Import DNS Records from BIND Zone Files**: Upload `.zone`/`.txt` files or paste BIND text (`$ORIGIN`, `$TTL`, `@`, `;` comments, multi-line parenthesized blocks), run **Parse & Preview** (`dry_run`), optionally overwrite existing non-default records, and persist to SQLite.
2. **Export Hosted Zones as JSON or BIND**: Preview, copy to clipboard, or download any Hosted Zone in valid **BIND (`.zone`)** or **JSON (`.json`)** format, plus bulk JSON export from the Hosted Zones list.
3. **Dark Mode**: Full Cloudscape-inspired Light & Dark theme toggle (`t` shortcut or navbar toggle) persisted in `localStorage`.
4. **Keyboard Shortcuts**: Press `?` anywhere in the console to open the shortcuts dialog:

| Shortcut | Action |
|---|---|
| `?` | Open / close Keyboard Shortcuts modal |
| `/` | Focus search bar in current table |
| `Ctrl + K` or `Alt + S` | Focus AWS global search bar |
| `c` | Create Hosted Zone (list / dashboard) or Create Record (inside zone) |
| `i` | Open Import BIND Zone File modal (inside zone) |
| `e` | Open Export Hosted Zone modal (inside zone) |
| `g` then `h` | Navigate to Hosted Zones |
| `g` then `d` | Navigate to Route 53 Dashboard |
| `t` | Toggle Dark / Light mode |
| `Delete` | Delete selected Hosted Zones or DNS Records |
| `Esc` | Close open modal / dropdown or clear row selection |

5. **Bulk Operations**: Multi-select checkboxes for **Bulk Delete** and **Bulk Export JSON** on Hosted Zones, and **Bulk Delete** & **Bulk Edit TTL** on DNS Records.

---

## Architecture Overview

```text
+--------------------------------------+      HTTPS / JSON + Bearer Token      +--------------------------------------+
|        Frontend (Vercel)             | ------------------------------------> |        Backend (Railway)             |
|   Next.js 15 (App Router) + TS       |                                       |    FastAPI + Uvicorn (Python 3.12)   |
|                                      | <------------------------------------ |                                      |
| - LoginView / SignupAdvanced / New   |                                       | - /api/auth/* (Login, OTP, Sessions) |
| - AwsConsoleShell (Nav, Shortcuts)   |                                       | - /api/hosted-zones/* (CRUD, Export) |
| - HostedZonesView & DetailView       |                                       | - /api/.../records/* (CRUD, BIND)    |
| - Auth / Theme / Notification Ctx    |                                       | - /api/dashboard (Metrics, Audit)    |
+--------------------------------------+                                       +------------------+-------------------+
                                                                                                  |
                                                                                                  v
                                                                               +--------------------------------------+
                                                                               |          SQLite Database             |
                                                                               |    (WAL mode, Foreign Keys ON)       |
                                                                               |  users | sessions | otp_codes        |
                                                                               |  hosted_zones | dns_records          |
                                                                               |  audit_logs                          |
                                                                               +--------------------------------------+
```

### Repository Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── auth_router.py       # Login, Register, OTP Send/Verify, Logout, Me
│   │   │   ├── zones_router.py      # Dashboard, Hosted Zones CRUD, Bulk ops, Export
│   │   │   └── records_router.py    # DNS Records CRUD, Bulk ops, BIND Import
│   │   ├── auth.py                  # PBKDF2 password hashing & Bearer session auth
│   │   ├── bind_parser.py           # BIND zone parser & BIND exporter
│   │   ├── config.py                # Env settings (DB path, CORS, SMTP/Resend)
│   │   ├── database.py              # SQLite schema DDL, WAL mode, FK enforcement
│   │   ├── main.py                  # FastAPI entrypoint, lifespan init & CORS
│   │   ├── schemas.py               # Pydantic v2 models
│   │   ├── seed.py                  # Initial demo user, zones, records & audit logs
│   │   └── validators.py            # Domain & per-record-type validation
│   ├── tests/
│   │   └── test_api.py              # Pytest API integration test suite
│   ├── .env.example                 # Environment variable template
│   ├── Procfile                     # Railway start command
│   ├── railway.json                 # Railway Nixpacks & healthcheck config
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                     # Next.js App Router pages
│   │   ├── components/              # AWS Sign-In/Sign-Up, Console Shell, Modals, Tables
│   │   ├── context/                 # AuthContext, ThemeContext, NotificationContext
│   │   ├── lib/                     # api.ts & keyboard.ts
│   │   └── types/route53.ts         # TypeScript domain interfaces
│   ├── .env.example
│   ├── .eslintrc.json
│   ├── next.config.ts
│   ├── package.json
│   └── tailwind.config.ts
├── .gitignore
└── README.md
```

---

## Database Schema (SQLite)

Foreign keys (`PRAGMA foreign_keys = ON`) and Write-Ahead Logging (`PRAGMA journal_mode = WAL`) are enabled on every SQLite connection.

```text
users (1) ──< (N) sessions
users (1) ──< (N) hosted_zones (1) ──< (N) dns_records
users (1) ──< (N) audit_logs
otp_codes (standalone email verification store)
```

1. **`users`**
   - `id` `TEXT PRIMARY KEY`
   - `account_id` `TEXT NOT NULL`
   - `username` `TEXT NOT NULL UNIQUE`
   - `email` `TEXT NOT NULL`
   - `password_hash` `TEXT NOT NULL` (PBKDF2-HMAC-SHA256 with 16-byte random salt)
   - `role` `TEXT NOT NULL CHECK(role IN ('root', 'iam')) DEFAULT 'iam'`
   - `created_at` `TEXT NOT NULL`

2. **`sessions`**
   - `token` `TEXT PRIMARY KEY`
   - `user_id` `TEXT NOT NULL` → `REFERENCES users(id) ON DELETE CASCADE`
   - `created_at` `TEXT NOT NULL`
   - `expires_at` `TEXT NOT NULL`

3. **`hosted_zones`**
   - `id` `TEXT PRIMARY KEY` (e.g. `Z0...`)
   - `user_id` `TEXT NOT NULL` → `REFERENCES users(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL`
   - `description` `TEXT NOT NULL DEFAULT ''`
   - `zone_type` `TEXT NOT NULL CHECK(zone_type IN ('public', 'private')) DEFAULT 'public'`
   - `vpc_id` `TEXT NOT NULL DEFAULT ''`
   - `vpc_region` `TEXT NOT NULL DEFAULT ''`
   - `caller_reference` `TEXT NOT NULL`
   - `name_servers` `TEXT NOT NULL` (JSON array of 4 AWS NS hostnames)
   - `tags` `TEXT NOT NULL DEFAULT '{}'` (JSON key-value object)
   - `created_at` `TEXT NOT NULL`
   - `updated_at` `TEXT NOT NULL`
   - `UNIQUE(user_id, name, zone_type)`

4. **`dns_records`**
   - `id` `TEXT PRIMARY KEY`
   - `hosted_zone_id` `TEXT NOT NULL` → `REFERENCES hosted_zones(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL`
   - `record_type` `TEXT NOT NULL CHECK(record_type IN ('A','AAAA','CNAME','TXT','MX','NS','PTR','SRV','CAA','SOA'))`
   - `ttl` `INTEGER NOT NULL DEFAULT 300`
   - `"values"` `TEXT NOT NULL` (JSON array of strings)
   - `routing_policy` `TEXT NOT NULL DEFAULT 'Simple'`
   - `routing_config` `TEXT NOT NULL DEFAULT '{}'` (JSON object)
   - `is_alias` `INTEGER NOT NULL DEFAULT 0`
   - `alias_target` `TEXT NOT NULL DEFAULT ''`
   - `evaluate_target_health` `INTEGER NOT NULL DEFAULT 0`
   - `is_default` `INTEGER NOT NULL DEFAULT 0`
   - `created_at` `TEXT NOT NULL`
   - `updated_at` `TEXT NOT NULL`

5. **`audit_logs`**
   - `id` `TEXT PRIMARY KEY`
   - `user_id` `TEXT NOT NULL` → `REFERENCES users(id) ON DELETE CASCADE`
   - `action` `TEXT NOT NULL`
   - `resource_type` `TEXT NOT NULL`
   - `resource_id` `TEXT NOT NULL`
   - `summary` `TEXT NOT NULL`
   - `created_at` `TEXT NOT NULL`

6. **`otp_codes`**
   - `email` `TEXT PRIMARY KEY`
   - `code` `TEXT NOT NULL`
   - `expires_at` `TEXT NOT NULL`
   - `verified` `INTEGER NOT NULL DEFAULT 0`
   - `created_at` `TEXT NOT NULL`

Indexes: `idx_sessions_user`, `idx_hosted_zones_user`, `idx_hosted_zones_name`, `idx_dns_records_zone`, `idx_dns_records_type`, `idx_audit_logs_user`.

---

## API Overview

Protected endpoints require `Authorization: Bearer <token>`.

### Health & Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | API status and links to `/docs` & `/api/health` |
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/login` | Public | Authenticate IAM or Root user and issue session token |
| `POST` | `/api/auth/register` | Public | Create a new IAM/Root user |
| `POST` | `/api/auth/send-otp` | Public | Generate 6-digit OTP and send via Resend / SMTP / mock fallback |
| `POST` | `/api/auth/verify-otp` | Public | Verify 6-digit OTP stored in SQLite |
| `POST` | `/api/auth/logout` | Bearer | Invalidate current session token |
| `GET` | `/api/auth/me` | Bearer | Return current authenticated user |

### Dashboard & Hosted Zones
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/dashboard` | Bearer | Live zone/record counts, type distribution, recent activity |
| `GET` | `/api/hosted-zones` | Bearer | List zones (`page`, `page_size`, `search`, `zone_type`, `sort_by`, `sort_dir`) |
| `POST` | `/api/hosted-zones` | Bearer | Create a hosted zone (auto-creates apex `NS` & `SOA` records) |
| `GET` | `/api/hosted-zones/{zone_id}` | Bearer | Get hosted zone details |
| `PATCH` | `/api/hosted-zones/{zone_id}` | Bearer | Update description, type, VPC, or tags |
| `DELETE` | `/api/hosted-zones/{zone_id}` | Bearer | Delete hosted zone and cascade records |
| `POST` | `/api/hosted-zones/bulk-delete` | Bearer | Bulk delete multiple hosted zones |
| `POST` | `/api/hosted-zones/bulk-export` | Bearer | Bulk export selected hosted zones as JSON |
| `GET` | `/api/hosted-zones/{zone_id}/export` | Bearer | Export single hosted zone (`?format=json` or `?format=bind`) |

### DNS Records
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/hosted-zones/{zone_id}/records` | Bearer | List records (`page`, `page_size`, `search`, `record_type`, sorting) |
| `POST` | `/api/hosted-zones/{zone_id}/records` | Bearer | Create a DNS record with type-specific validation |
| `GET` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Bearer | Get single DNS record |
| `PATCH` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Bearer | Update DNS record |
| `DELETE` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Bearer | Delete non-default DNS record |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-delete` | Bearer | Bulk delete non-default records |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-ttl` | Bearer | Bulk update TTL for selected records |
| `POST` | `/api/hosted-zones/{zone_id}/records/import-bind` | Bearer | Parse/preview (`dry_run`) or import BIND zone file |

---

## Setup Instructions (Local Development)

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
- Swagger UI: `http://localhost:8000/docs`
- *(Optional)* To deliver real signup OTP emails to any user's inbox, fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (Google App Password), and `SMTP_FROM`—or `RESEND_API_KEY`—inside `backend/.env`.

### 2. Frontend (Next.js + TypeScript)
```bash
cd frontend
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```
- Web Console: `http://localhost:3000`

### 3. Pre-Seeded Demo Credentials
On first startup, the backend automatically seeds sample Hosted Zones (`acme-cloud.io`, `internal.acme.corp`, `dev-sandbox.net`) and 2 demo users:
- **IAM user**: Account ID `1234-5678-9012` → **Next** → IAM user name `admin` → Password `password123`
- **Root user**: Email `root@acme-cloud.io` → **Next** → Password `password123`
- You can also click **New to AWS? Sign up** to register a new user.

### 4. Running Tests & Checks
```bash
# Backend integration tests
cd backend
pytest -v

## Live Deployment

| Component | Deployment Link |
|---|---|
| **Frontend** | https://aws-route53-frontend-tawny.vercel.app/ |
| **Backend API** | https://aws-route53-clone-production-de810edf.up.railway.app |
| **API Documentation** | https://aws-route53-clone-production-de810edf.up.railway.app/docs |

**Hosting:**
- Frontend: Vercel
- Backend: Railway
- Database: Persistent SQLite on Railway

# Frontend typecheck, lint & production build
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```
