# AWS Route 53 Clone

A full-stack, persistent functional clone of the **Amazon Route 53** console built with **Next.js (TypeScript)**, **FastAPI**, and **SQLite**, designed to replicate the authentic AWS Management Console / Route 53 Cloudscape UI and core DNS management workflows.

---

## Features

### Core Requirements
- **Mocked AWS Authentication & Session Persistence**:
  - AWS Sign-In experience supporting **IAM user** and **Root user** login flows, Account ID display (`1234-5678-9012`), creating new mocked IAM users, and sign-out.
  - Persistent SQLite-backed bearer session tokens (`sessions` table) validated via `/api/auth/me` across reloads.
- **Hosted Zones (Full CRUD + Search + Filter + Pagination + Modals + Notifications)**:
  - View Hosted Zones with sortable columns, search by domain/ID/description, filter by **Public** / **Private** zone type, and configurable pagination.
  - Create **Public** or **Private** (VPC ID + Region) hosted zones with optional tags; automatically provisions 4 authoritative AWS-style `NS` servers and default `SOA` record.
  - Edit Hosted Zone description, type, and VPC association; Delete with AWS-style `"delete"` confirmation modal.
- **DNS Records (Full CRUD + Search + Filter + Pagination)**:
  - Full support for **`A`**, **`AAAA`**, **`CNAME`**, **`TXT`**, **`MX`**, **`NS`**, **`PTR`**, **`SRV`**, **`CAA`** (and default **`SOA`**) record types with per-type validation.
  - Supports multi-line record values, TTL presets, routing policy selection (`Simple`, `Weighted`, `Latency`, `Failover`, `Geolocation`, `Multivalue answer`), and **Alias** targets.
  - Search records by name/value, filter by record type, sort columns, and paginate results.
- **Route 53 Console UI/UX**:
  - AWS Global Top Bar (Services dropdown, `[Alt+S]` quick jump search, Notifications history bell, `Global` region indicator, Account menu).
  - Collapsible Route 53 navigation sidebar, breadcrumb trail, Cloudscape Flashbar notifications, and AWS-styled modals.
- **Mocked Route 53 Sections ("Coming Soon" Placeholders)**:
  - **Dashboard** (live zone/record stats + activity feed + mocked preview cards)
  - **Traffic Policies** (`/traffic-policies`)
  - **Health Checks** (`/health-checks`)
  - **Resolver** (`/resolver`)
  - **Profiles** (`/profiles`)

### Bonus Features (All Implemented)
1. **Import DNS Records from BIND Zone Files**: Upload `.zone`/`.txt` files or paste BIND syntax (`$ORIGIN`, `$TTL`, `@`, comments, multi-line records), preview parsed records (`dry_run`), optionally overwrite existing non-default records, and persist to SQLite.
2. **Export Hosted Zones as BIND or JSON**: Preview, copy, or download any Hosted Zone in valid **BIND (`.zone`)** format or **JSON (`.json`)**, plus bulk JSON export from the Hosted Zones list.
3. **Dark Mode**: Full Cloudscape-inspired Light & Dark theme toggle (`t` shortcut or top navbar button) persisted in `localStorage`.
4. **Keyboard Shortcuts**: Press `?` anywhere to view shortcuts (`/` focus search, `c` create zone/record, `i` import BIND, `e` export zone, `g h` Hosted Zones, `g d` Dashboard, `t` toggle theme, `Esc` close/clear).
5. **Bulk Operations**: Multi-select checkboxes for **Bulk Delete** and **Bulk Export JSON** on Hosted Zones, and **Bulk Delete** & **Bulk Edit TTL** on DNS Records.

---

## Architecture Overview

```text
+-----------------------------------+        HTTPS / JSON + Bearer Token        +-----------------------------------+
|      Frontend (Vercel)            | ----------------------------------------> |      Backend (Railway)            |
|  Next.js 15 + React 19 + TS       |                                           |  FastAPI + Uvicorn (Python 3.12)  |
|                                   | <---------------------------------------- |                                   |
|  - AwsConsoleShell & Cloudscape   |                                           |  - /api/auth/* (Login, Register)  |
|  - AuthContext / ThemeContext     |                                           |  - /api/hosted-zones/* (CRUD)     |
|  - HostedZones & Records Views    |                                           |  - /api/.../records/* (CRUD/BIND) |
+-----------------------------------+                                           +-----------------+-----------------+
                                                                                                  |
                                                                                                  v
                                                                                +-----------------------------------+
                                                                                |         SQLite Database           |
                                                                                |  (WAL mode, Foreign Keys ON)      |
                                                                                |  users | sessions | hosted_zones  |
                                                                                |  dns_records | audit_logs         |
                                                                                +-----------------------------------+
```

### Repository Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── auth_router.py       # Authentication & session endpoints
│   │   │   ├── zones_router.py      # Hosted Zones CRUD, Dashboard, Export, Bulk ops
│   │   │   └── records_router.py    # DNS Records CRUD, Bulk ops, BIND Import
│   │   ├── auth.py                  # PBKDF2 password hashing & Bearer session dependency
│   │   ├── bind_parser.py           # BIND zone file parser & BIND exporter
│   │   ├── config.py                # Environment configuration (DB path, CORS)
│   │   ├── database.py              # SQLite schema DDL & connection context manager
│   │   ├── main.py                  # FastAPI entrypoint & CORS middleware
│   │   ├── schemas.py               # Pydantic v2 request/response schemas
│   │   ├── seed.py                  # Initial demo user & sample Hosted Zones/Records
│   │   └── validators.py            # Domain & DNS record type validators
│   ├── tests/
│   │   └── test_api.py              # Pytest API integration tests
│   ├── Procfile                     # Railway process file
│   ├── railway.json                 # Railway deployment config
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                     # Next.js App Router pages
│   │   ├── components/              # AWS Console UI, Tables, Forms, Modals
│   │   ├── context/                 # Auth, Theme, and Flashbar Notification providers
│   │   ├── lib/api.ts               # Typed API client
│   │   └── types/route53.ts         # TypeScript domain models
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Database Schema (SQLite)

Foreign keys (`PRAGMA foreign_keys = ON`) and Write-Ahead Logging (`PRAGMA journal_mode = WAL`) are enabled on every connection.

1. **`users`**
   - `id` `TEXT PRIMARY KEY`
   - `account_id` `TEXT NOT NULL`
   - `username` `TEXT NOT NULL UNIQUE`
   - `email` `TEXT NOT NULL`
   - `password_hash` `TEXT NOT NULL` (PBKDF2-HMAC-SHA256 with 16-byte random salt)
   - `role` `TEXT NOT NULL` (`'root'` | `'iam'`)
   - `created_at` `TEXT NOT NULL`

2. **`sessions`**
   - `token` `TEXT PRIMARY KEY`
   - `user_id` `TEXT NOT NULL` → `REFERENCES users(id) ON DELETE CASCADE`
   - `created_at` `TEXT NOT NULL`
   - `expires_at` `TEXT NOT NULL`

3. **`hosted_zones`**
   - `id` `TEXT PRIMARY KEY` (e.g., `Z0...`)
   - `user_id` `TEXT NOT NULL` → `REFERENCES users(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL`
   - `description` `TEXT NOT NULL`
   - `zone_type` `TEXT NOT NULL` (`'public'` | `'private'`)
   - `vpc_id` `TEXT NOT NULL`
   - `vpc_region` `TEXT NOT NULL`
   - `caller_reference` `TEXT NOT NULL`
   - `name_servers` `TEXT NOT NULL` (JSON array of 4 AWS NS hostnames)
   - `tags` `TEXT NOT NULL` (JSON key-value object)
   - `created_at` `TEXT NOT NULL`
   - `updated_at` `TEXT NOT NULL`
   - `UNIQUE(user_id, name, zone_type)`

4. **`dns_records`**
   - `id` `TEXT PRIMARY KEY`
   - `hosted_zone_id` `TEXT NOT NULL` → `REFERENCES hosted_zones(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL`
   - `record_type` `TEXT NOT NULL` (`A`, `AAAA`, `CNAME`, `TXT`, `MX`, `NS`, `PTR`, `SRV`, `CAA`, `SOA`)
   - `ttl` `INTEGER NOT NULL`
   - `"values"` `TEXT NOT NULL` (JSON array of strings)
   - `routing_policy` `TEXT NOT NULL`
   - `routing_config` `TEXT NOT NULL` (JSON object)
   - `is_alias` `INTEGER NOT NULL` (`0` | `1`)
   - `alias_target` `TEXT NOT NULL`
   - `evaluate_target_health` `INTEGER NOT NULL` (`0` | `1`)
   - `is_default` `INTEGER NOT NULL` (`0` | `1`)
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
   - `verified` `INTEGER NOT NULL` (`0` | `1`)
   - `created_at` `TEXT NOT NULL`

---

## API Overview

All endpoints (except `/api/health`, `/api/auth/login`, `/api/auth/register`) require `Authorization: Bearer <token>`.

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate IAM or Root user and issue session token |
| `POST` | `/api/auth/register` | Create a new mocked IAM/Root user |
| `POST` | `/api/auth/send-otp` | Generate and send 6-digit email verification OTP (SMTP / Resend / mock fallback) |
| `POST` | `/api/auth/verify-otp` | Verify 6-digit email OTP stored in SQLite |
| `POST` | `/api/auth/logout` | Invalidate current session token |
| `GET` | `/api/auth/me` | Return current authenticated user |

### Dashboard & Hosted Zones
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/dashboard` | Live zone/record counts, type breakdown, recent activity |
| `GET` | `/api/hosted-zones` | List zones with `page`, `page_size`, `search`, `zone_type`, `sort_by`, `sort_dir` |
| `POST` | `/api/hosted-zones` | Create a hosted zone (auto-creates apex `NS` & `SOA` records) |
| `GET` | `/api/hosted-zones/{zone_id}` | Get hosted zone details |
| `PATCH` | `/api/hosted-zones/{zone_id}` | Update description, type, VPC, or tags |
| `DELETE` | `/api/hosted-zones/{zone_id}` | Delete hosted zone and cascade records |
| `POST` | `/api/hosted-zones/bulk-delete` | Bulk delete multiple hosted zones |
| `POST` | `/api/hosted-zones/bulk-export` | Bulk export selected hosted zones as JSON |
| `GET` | `/api/hosted-zones/{zone_id}/export` | Export single hosted zone (`?format=json` or `?format=bind`) |

### DNS Records
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/hosted-zones/{zone_id}/records` | List records with `page`, `page_size`, `search`, `record_type`, sorting |
| `POST` | `/api/hosted-zones/{zone_id}/records` | Create a DNS record with type-specific validation |
| `GET` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Get single DNS record |
| `PATCH` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Update DNS record |
| `DELETE` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Delete non-default DNS record |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-delete` | Bulk delete non-default records |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-ttl` | Bulk update TTL for selected records |
| `POST` | `/api/hosted-zones/{zone_id}/records/import-bind` | Parse/preview (`dry_run`) or import BIND zone file |

---

## Local Setup Instructions

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger UI): `http://localhost:8000/docs`
- Run backend tests:
  ```bash
  pytest -v
  ```

### 2. Frontend (Next.js + TypeScript)
```bash
cd frontend
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```
- App URL: `http://localhost:3000`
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