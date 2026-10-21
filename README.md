# AICTE FDR Portal — SIH26265

A centralized Security Deposit / Fixed Deposit Receipt (FDR) Management Portal for AICTE. Institutions submit FDR documents digitally, and AICTE admins review, approve, track maturity dates, flag discrepancies, and manage refunds — all in one place.

---

## Features

- Institution registration and digital FDR submission
- Admin approval workflow (Submitted → Under Review → Approved → Refund Initiated → Refunded)
- Validity tracking — Active / Expiring / Matured status on every FDR
- Automated alerts for FDRs expiring within 30 days and matured FDRs
- Renewal workflow — institutions can submit a linked renewal FDR for expiring/matured ones
- Discrepancy flagging — admin can flag FDRs with a reason, institution is notified
- Audit trail — complete status history for every FDR
- Reports — Institution-wise summary, Upcoming Maturity (90 days), Renewal History
- Role-based access — Institution vs AICTE Admin
- In-app notifications on every status change

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js + Tailwind CSS + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | JWT (role-based) |
| File Upload | Multer |

---

## Project Structure

```
fdr-portal/
├── client/          # React frontend (port 3001)
│   └── src/
│       ├── pages/   # Login, Register, Dashboard, SubmitFDR, FDRDetail, AdminDashboard, Reports
│       ├── components/
│       ├── context/
│       └── api/
└── server/          # Node/Express backend (port 5001)
    ├── controllers/
    ├── routes/
    ├── middleware/
    ├── schema.sql
    └── migration.sql
```

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- PostgreSQL

### 1. Database Setup

```bash
createdb fdr_portal
psql fdr_portal < server/schema.sql
```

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
```

```bash
npm install
npm run dev
```

Server runs at `http://localhost:5001`

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:3001`

### 4. Create Admin User

```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"AICTE Admin","email":"admin@aicte.in","password":"admin123","role":"aicte_admin"}'
```

---

## Usage

| Role | URL | Login |
|------|-----|-------|
| AICTE Admin | `http://localhost:3001` | admin@aicte.in / admin123 |
| Institution | `http://localhost:3001/register` | Register first |

### Run Migration (if updating existing DB)
```bash
psql fdr_portal < server/migration.sql
```

---

## Problem Statement

**SIH26265** — Streamline of Security Deposit / FDR Portal  
Organization: AICTE, Ministry of Education, Government of India
