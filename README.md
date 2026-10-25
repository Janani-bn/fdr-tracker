# AICTE FDR Portal — SIH26265

A centralized Security Deposit / Fixed Deposit Receipt (FDR) Management Portal for AICTE. Institutions submit FDR documents digitally, and AICTE admins review, approve, track maturity dates, verify via bank APIs, flag discrepancies, and manage refunds — all in one place.

---

## Demo Login Credentials

> All demo accounts use password: **`demo123`**

### AICTE Staff

| Role | Email | Access |
|------|-------|--------|
| AICTE Admin | `admin@aicte.gov.in` | Review FDRs, verify, flag, reports, audit log, release requests |
| Verifier | `verifier@aicte.gov.in` | View all FDRs, add bank verifications, add scrutiny observations |
| Approver | `approver@aicte.gov.in` | Approve/reject FDR status and release requests |
| Super Admin | `superadmin@aicte.gov.in` | Full access — includes alert settings and manual maturity scan |

### Institutions

| Institution | Email | FDRs |
|------------|-------|------|
| Vellore Institute of Technology | `vit@institution.in` | 3 FDRs — 1 matured, 1 expiring, 1 under review |
| SRM Institute of Science and Technology | `srm@institution.in` | 3 FDRs — 1 matured (approved), 1 active, 1 submitted |
| JNTU Hyderabad | `jntu@institution.in` | 2 FDRs — both approved |
| Cochin University of Science and Technology | `cusat@institution.in` | 2 FDRs — 1 expiring, 1 under review |
| BITS Pilani | `bits@institution.in` | 2 FDRs — 1 refunded, 1 active (renewal of refunded) |
| Manipal Institute of Technology | `manipal@institution.in` | 2 FDRs — 1 rejected, 1 refund initiated (flagged) |

### Role Capabilities at a Glance

| Capability | Institution | Verifier | AICTE Admin | Approver | Super Admin |
|------------|:-----------:|:--------:|:-----------:|:--------:|:-----------:|
| Submit FDR | ✅ | — | — | — | — |
| View own FDRs | ✅ | — | — | — | — |
| View all FDRs | — | ✅ | ✅ | ✅ | ✅ |
| Update FDR status | — | — | ✅ | ✅ | ✅ |
| Bank verification | — | ✅ | ✅ | ✅ | ✅ |
| Flag / Unflag FDR | — | ✅ | ✅ | ✅ | ✅ |
| Scrutiny observations | — | ✅ | ✅ | ✅ | ✅ |
| Request release/refund | ✅ | — | — | — | — |
| Review release requests | — | — | ✅ | ✅ | ✅ |
| Reports & dashboard | — | ✅ | ✅ | ✅ | ✅ |
| Audit log | — | — | ✅ | — | ✅ |
| Alert settings | — | — | — | — | ✅ |
| Trigger maturity scan | — | — | — | — | ✅ |

---

## Features

### Core Workflow
- Institution registration and digital FDR submission with file upload (PDF/JPG/PNG, 5MB max)
- Admin approval workflow (Submitted → Under Review → Approved → Refund Initiated → Refunded)
- Validity tracking — Active / Expiring / Matured status computed automatically on every FDR
- Renewal workflow — institutions can submit a linked renewal FDR for expiring/matured ones
- Release/refund request workflow with conditions checklist and admin review

### Bank Verification
- **Manual verification** — admins enter bank-confirmed details with field-by-field comparison grid (match/mismatch highlighting)
- **Mock Bank API integration** — one-click automated verification simulating a bank API call, auto-flags on mismatch
- Verification methods tracked: manual, bank portal, bank letter, phone, bank API

### Monitoring & Alerts
- Automated daily maturity scanner (runs at 8:00 AM via cron) with configurable thresholds
- **Configurable alert settings** — super admins manage alert thresholds (e.g. 60/30/15/7 days before maturity)
- Escalation to super admins for overdue verifications (>14 days) and un-renewed matured FDRs (>30 days)
- Discrepancy flagging with reasons — institution is notified instantly

### Risk Scoring Engine
- **Combined risk score** computed per FDR from 8 weighted signals: bank verification mismatch, manual flag, missing document, overdue verification, amount mismatch, matured with no action, scrutiny observations, expiring but unverified
- Classifies each FDR as **Low / Medium / High Risk** (0–30 / 31–60 / 61+)
- **Risk Queue page** (`/admin/risk-queue`) ranks all active FDRs by score — highest priority first
- **Explainable output** — every score comes with a factor-by-factor breakdown showing what triggered it and why
- Inline risk panel on each FDR Detail page for admins; high-risk banner on the dashboard Overview tab

### Dashboard & Reports
- **Admin dashboard** with stat cards, pie chart (status distribution), and bar chart (attention required)
- High-risk banner on overview when any FDRs exceed the risk threshold, links directly to Risk Queue
- Expiring FDRs, matured FDRs, and pending verification lists on the overview
- **Reports page** with 4 tabs: Institution-wise summary, Upcoming Maturity (90 days), Renewal History, Missing Documents
- **CSV export** on every report tab with date-stamped filenames

### Notifications
- In-app notifications on every status change, verification result, and flag action
- Navbar dropdown showing latest 5 with "View all" link
- **Full notifications page** (`/notifications`) with unread filtering, mark-all-read, and direct FDR links

### Audit & Security
- **Audit trail** — complete log of all actions with user, role, IP, entity, and details; filterable and CSV-exportable
- **Scrutiny observations** — admins can add categorized notes (general, document issue, amount discrepancy, compliance, follow-up) on any FDR
- **AES-256-GCM encryption** for sensitive fields at rest (FDR number, bank name, branch, document URL)
- Role-based access control with 5 roles: institution, aicte_admin, verifier, approver, super_admin
- Helmet security headers, CORS whitelist, rate limiting (login: 10/15min, API: 100/min)
- JWT authentication with 24-hour token expiry
- Secure file uploads with type filtering and size limits

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js + Tailwind CSS + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | JWT (role-based, 5 roles) |
| Charts | Recharts |
| File Upload | Multer |
| Encryption | AES-256-GCM (Node.js crypto) |
| Email | Nodemailer (optional, falls back to console) |
| Scheduler | node-cron |

---

## Project Structure

```
fdr-portal/
├── client/                            # React frontend (port 3001)
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx                   # App entry point
│       ├── App.jsx                    # Routes and layout
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── InstitutionDashboard.jsx
│       │   ├── SubmitFDR.jsx
│       │   ├── FDRDetail.jsx          # Bank verification, observations, release requests
│       │   ├── AdminDashboard.jsx     # Charts, stats, FDR list with filters
│       │   ├── Reports.jsx            # 4-tab reports with CSV export
│       │   ├── ReleaseRequest.jsx
│       │   ├── ReleaseRequestsAdmin.jsx
│       │   ├── AuditLog.jsx           # Filterable audit trail with CSV export
│       │   ├── AlertSettings.jsx      # Configurable alert thresholds
│       │   ├── Notifications.jsx      # Full notifications page
│       │   └── RiskQueue.jsx          # FDRs ranked by combined risk score
│       ├── components/
│       │   ├── Navbar.jsx             # Nav links, notification dropdown
│       │   ├── ProtectedRoute.jsx
│       │   └── StatusBadge.jsx
│       ├── context/AuthContext.jsx
│       ├── api/index.js
│       └── utils/exportCsv.js
└── server/                            # Node/Express backend (port 5001)
    ├── server.js                      # App entry point
    ├── config/
    │   └── db.js                      # PostgreSQL connection pool
    ├── controllers/
    │   ├── authController.js
    │   ├── fdrController.js
    │   ├── adminController.js
    │   ├── bankVerificationController.js
    │   ├── releaseController.js
    │   ├── auditController.js
    │   ├── alertConfigController.js
    │   ├── scrutinyController.js
    │   └── riskController.js          # Risk score endpoints
    ├── routes/
    │   ├── auth.js
    │   ├── fdr.js
    │   ├── admin.js
    │   └── release.js
    ├── middleware/
    │   ├── auth.js                    # JWT verification + role-based access
    │   ├── auditLogger.js             # Audit trail middleware
    │   └── rateLimiter.js             # Login + API rate limiting
    ├── services/
    │   ├── scheduler.js               # Daily maturity scanner + escalation
    │   ├── emailService.js            # Nodemailer transport
    │   ├── bankApiService.js          # Mock bank API verification
    │   └── riskScoringService.js      # Weighted risk score computation
    ├── utils/
    │   └── encryption.js              # AES-256-GCM encrypt/decrypt
    ├── schema.sql                     # Initial database schema
    ├── migration.sql                  # Adds renewal and flagging columns
    ├── migration_v2.sql               # Audit logs, release requests, bank verifications, alert configs
    └── migration_v3.sql               # Scrutiny observations
```

---

## Setup Instructions

### Prerequisites
- Node.js v16+
- PostgreSQL

### 1. Database Setup

```bash
createdb fdr_portal
psql fdr_portal < server/schema.sql
psql fdr_portal < server/migration.sql
psql fdr_portal < server/migration_v2.sql
psql fdr_portal < server/migration_v3.sql
```

> Migrations must be run in order. `schema.sql` creates the base tables, `migration.sql` adds renewal and flagging columns, `migration_v2.sql` adds audit logs, release requests, bank verifications and alert configs, `migration_v3.sql` adds scrutiny observations.

### 2. Backend Setup

```bash
cd server
cp .env.example .env
```

Edit `.env` with your values:
```
PORT=5001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fdr_portal
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_secret_key
ENCRYPTION_KEY=your_encryption_key_for_sensitive_data

# Email notifications (optional — logs to console if not set)
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=
EMAIL_PASS=
EMAIL_FROM=noreply@aicte-fdr.gov.in
```

> **Note:** `ENCRYPTION_KEY` is optional. If not set, sensitive fields are stored in plaintext with a console warning. Once set, new FDR submissions will have fields encrypted. Existing unencrypted data continues to work.
>
> **Note:** Email settings are optional. If not configured, all email notifications are logged to the console instead of being sent.

```bash
npm install
npm start
```

Server runs at `http://localhost:5001`

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:3001`

### 4. Seed Demo Data (optional)

To populate the database with demo institutions, FDRs, verifications, release requests, and audit logs:

```bash
cd server
node seed.js
```

This creates 10 users across all 5 roles, 6 institutions, and 15 FDRs in various states. All seeded accounts use password `demo123`. See the **Demo Login Credentials** section at the top for the full list.

### 5. Create Users Manually

**Admin user:**
```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"AICTE Admin","email":"admin@aicte.in","password":"admin123","role":"aicte_admin"}'
```

**Super admin** (for alert settings and system controls):
```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Super Admin","email":"superadmin@aicte.in","password":"admin123","role":"super_admin"}'
```

**Institution user:** Register via the web UI at `/register`.

---

## Usage

| Role | Access | Capabilities |
|------|--------|-------------|
| Institution | Dashboard, Submit FDR, FDR Detail, Release Request, Notifications | Submit FDRs, view status, request release/refund |
| AICTE Admin | All admin pages | Review FDRs, verify, flag, reports, audit log |
| Verifier | Admin dashboard, FDR list | Verify FDRs, add observations |
| Approver | Admin dashboard, releases | Approve/reject FDRs and release requests |
| Super Admin | All + Alert Settings + Maturity Scan | Full access including system configuration |

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register user |
| POST | `/login` | Login (returns JWT) |
| GET | `/profile` | Get current user profile |

### FDR (`/api/fdr`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/submit` | Submit FDR (with file upload) |
| GET | `/my` | List institution's FDRs |
| GET | `/notifications` | User's notifications |
| PATCH | `/notifications/read` | Mark all read |
| GET | `/:id` | FDR detail + history + verifications + release requests |
| GET | `/:id/document` | Download FDR document |

### Admin (`/api/admin`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Dashboard stats and lists |
| GET | `/fdrs` | All FDRs with filters |
| PATCH | `/fdrs/:id/status` | Update FDR status |
| PATCH | `/fdrs/:id/flag` | Flag FDR |
| PATCH | `/fdrs/:id/unflag` | Unflag FDR |
| GET | `/reports` | All reports data |
| POST | `/fdrs/:id/verify` | Submit manual bank verification |
| POST | `/fdrs/:id/verify-bank-api` | Verify via mock bank API |
| GET | `/fdrs/:id/verification` | Get verification records |
| GET | `/fdrs/:id/observations` | Get scrutiny observations |
| POST | `/fdrs/:id/observations` | Add observation |
| DELETE | `/observations/:id` | Delete own observation |
| GET | `/fdrs/:id/risk` | Risk score + explanation for one FDR |
| GET | `/risk-queue` | All active FDRs ranked by risk score |
| GET | `/release-requests` | All release requests |
| PATCH | `/release-requests/:id` | Review release request |
| GET | `/audit-logs` | Filterable audit logs |
| GET | `/alert-configs` | Alert configurations |
| POST | `/alert-configs` | Create alert config |
| PATCH | `/alert-configs/:id` | Update alert config |
| DELETE | `/alert-configs/:id` | Delete alert config |
| POST | `/trigger-scan` | Trigger maturity scan manually |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |

### Release (`/api/release`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/submit` | Submit release/refund request |
| GET | `/my` | Institution's release requests |
| GET | `/fdr/:fdr_id` | Release requests for a specific FDR |

---

## Recent Fixes

| Fix | File(s) Changed |
|-----|----------------|
| Block re-approval/rejection of already-decided release requests | `server/controllers/releaseController.js` |
| Server-side validation: maturity date must be after deposit date; required fields; positive amount | `server/controllers/fdrController.js` |
| Client-side validation: maturity/deposit date check on submit form | `client/src/pages/SubmitFDR.jsx` |
| Document download now uses authenticated API endpoint instead of broken direct link | `client/src/pages/FDRDetail.jsx` |
| Decrypt `fdr_number` / `bank_name` in admin release requests list | `server/controllers/releaseController.js` |
| Hide "Update Status" button for verifier role (was visible but returned 403) | `client/src/pages/AdminDashboard.jsx` |

## Known Limitations

- **Bank API is simulated** — "Verify via Bank API" uses a randomised simulator (70% verified / 20% mismatch / 10% failed). Not connected to a real bank.
- **Email not configured by default** — all email notifications fall back to `console.log`. Set `EMAIL_HOST` etc. in `.env` to enable real delivery.
- **One document per FDR** — only a single `document_url` is stored per FDR record. Release requests have their own supporting document field.
- **No pagination** on the admin FDR list — returns all records. Acceptable for demo scale; add `LIMIT/OFFSET` for production.
- **Seeded FDRs have no uploaded file** — all 15 seeded FDRs have `document_url = NULL` (demo data). The risk engine correctly scores these as "missing document". Upload a real file when submitting through the UI.
- **Existing seeded data is stored in plaintext** — `ENCRYPTION_KEY` was not set when seed data was inserted. The decrypt function handles both encrypted and plaintext values transparently. New submissions after setting the key will be encrypted.

---

## Problem Statement

**SIH26265** — Streamline of Security Deposit / FDR Portal
Organization: AICTE, Ministry of Education, Government of India
