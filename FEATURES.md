# AICTE FDR Portal — Feature Reference (SIH26265)

Use this document during the demo and Q&A. It maps every requirement from the problem statement to what we built, explains the tech choices, and gives you quick answers for common judge questions.

---

## Problem Statement Requirements vs. Implementation

### 1. Centralized Security Deposit/FDR Repository
**Requirement:** Maintain institution-wise and instrument-wise records, supporting documents and status in a single portal.

**What we built:**
- PostgreSQL database with `institutions`, `fdr_submissions`, `status_history`, `bank_verifications`, `release_requests`, and `scrutiny_observations` tables
- Every FDR is linked to an institution via `institution_id` and tracked with a unique `submission_id`
- Full lifecycle tracking: Submitted → Under Review → Approved → Refund Initiated → Refunded (or Rejected)
- Institution dashboard shows all their FDRs with status filters
- Admin dashboard shows all FDRs across all institutions with search, status, validity, and region filters

**Where to demo:** Admin Dashboard → "All FDR Submissions" tab, filter by status/region/search

---

### 2. Digital Document Management
**Requirement:** Enable secure uploading, storage, retrieval and review of FDRs, deposit confirmations and other prescribed records.

**What we built:**
- File upload via Multer with type validation (PDF, JPG, PNG only) and 5MB size limit
- Documents stored on the server filesystem under `/uploads/` with unique filenames
- Authenticated file serving — only the owning institution and admin roles can download
- FDR Detail page shows the uploaded document with a download link
- Release/refund requests also support document uploads

**Where to demo:** Submit FDR page (file upload), FDR Detail page (document download link)

---

### 3. Verification and Discrepancy Detection
**Requirement:** Facilitate verification through authorized sources and flag missing information, inconsistencies or documents requiring further scrutiny.

**What we built:**
- **Manual Bank Verification:** Admin enters bank-confirmed values (FDR number, amount, bank name, branch, dates). A comparison grid shows each field side-by-side with green checkmark for match, red X for mismatch
- **Automated Bank API Verification:** One-click "Verify via Bank API" simulates calling a bank's verification service. 70% verified, 20% mismatch, 10% failed — realistic distribution for demo
- **Auto-flagging:** When verification returns mismatch or failed, the FDR is automatically flagged and the institution gets a notification
- **Discrepancy Detection:** Admins can flag any FDR manually with a reason. Flagged FDRs are highlighted in red across the dashboard
- **Missing Documents Report:** Identifies FDRs without uploaded documents or without a completed bank verification
- **Verification methods tracked:** manual, bank portal, bank letter, phone verification, bank API

**Where to demo:** FDR Detail page → Bank Verification section (both buttons), Reports → Missing Documents tab

**Key point for judges:** The system clearly distinguishes between institution-submitted data and independently verified bank data. The comparison grid makes discrepancies immediately visible.

---

### 4. Automated Validity and Maturity Tracking
**Requirement:** Monitor relevant dates and generate advance reminders for expiring or maturing instruments.

**What we built:**
- **Daily automated scanner** runs at 8:00 AM via `node-cron`
- **Configurable alert thresholds** stored in `alert_configurations` table — default: 60, 30, 15, 7 days before maturity
- Automatic notifications sent to institution users when their FDR approaches maturity
- **Validity status computed in real-time:** Active / Expiring (within 30 days) / Matured (past maturity date)
- Dashboard highlights expiring FDRs (amber cards) and matured FDRs (red cards) prominently
- **Escalation:** Overdue items (pending verification >14 days, un-renewed matured FDRs >30 days) are escalated to super admins

**Where to demo:** Admin Dashboard → Expiring and Matured sections, Alert Settings page (configurable thresholds)

---

### 5. Renewal and Replacement Monitoring
**Requirement:** Track submission of renewed or replacement instruments and maintain a complete history of changes.

**What we built:**
- Institutions see a "Submit Renewal FDR" button on expiring/matured FDRs
- Renewal FDRs are linked to the original via `renewal_of` field
- FDR Detail page shows "Renewal of [original ID]" and "Renewed as [new ID]" badges
- **Renewal History Report** tab shows all renewal submissions with original-to-new mapping
- Submission IDs for renewals start with "RNW-" prefix for easy identification

**Where to demo:** FDR Detail page (renewal badges), Reports → Renewal History tab

---

### 6. Release and Refund Workflow
**Requirement:** Facilitate submission, processing and status tracking of release or refund requests.

**What we built:**
- Institutions submit release/refund requests for approved FDRs with:
  - Request type selection (Release / Refund)
  - Reason for request
  - Conditions checklist (5 compliance conditions to acknowledge)
  - Optional supporting document upload
- Duplicate prevention — can't submit another request if one is already pending
- Admin review workflow: Pending → Under Review → Approved / Rejected
- On approval, the FDR status automatically transitions to "Refund Initiated"
- Full tracking visible on the FDR Detail page

**Where to demo:** As institution → FDR Detail → "Request Release/Refund" button; As admin → Release Requests page (accessible via FDR detail)

---

### 7. Automated Alerts and Escalation
**Requirement:** Notify relevant stakeholders about pending verification, approaching deadlines, overdue actions and unresolved cases.

**What we built:**
- **In-app notifications** generated for: status changes, bank verification results, flagging, release request updates, maturity warnings
- **Full notifications page** at `/notifications` with unread filtering and "Mark all read"
- **Navbar bell icon** with unread count badge and pulse animation
- **Email notification system** built with Nodemailer:
  - The email service is fully implemented and integrated into the scheduler and escalation logic
  - Maturity warnings (60/30/15/7 days before expiry) and escalation alerts trigger email sends
  - In the current prototype, emails are logged to the server console (visible in the terminal) instead of being sent, since no SMTP server is connected
  - In production, this connects to AICTE's email infrastructure — the code is ready, just needs SMTP credentials in the environment config
  - **All notifications are also delivered in-app in real-time** regardless of email configuration, so no alerts are ever missed
- **Escalation logic:** The scheduler escalates overdue items to super admins automatically
- **Configurable thresholds:** Super admins can add/edit/toggle/delete alert thresholds from the Alert Settings page

**Where to demo:** Notifications page, Alert Settings page, navbar bell icon. For email: run "Run Maturity Scan Now" from Alert Settings and check the server terminal for logged email output.

---

### 8. Dashboard and Management Reports
**Requirement:** Provide consolidated information on active, expiring, matured, renewed, released and pending deposits/FDRs.

**What we built:**
- **Admin Dashboard with:**
  - 6 stat cards: Total, Pending Review, Approved, Expiring Soon, Matured, Flagged
  - Total Approved Amount and Total Refunded Amount (gradient cards)
  - **Pie chart** — FDR status distribution (Recharts)
  - **Bar chart** — Attention required (active vs expiring vs matured vs flagged)
  - Expiring FDRs list (next 30 days)
  - Matured FDRs list (overdue)
  - Pending Verification list (waiting >X days)
  - Recent Activity feed
- **Reports page with 4 tabs:**
  1. **Institution-wise:** Total, approved, pending, refunded, active amount, expiring, matured, flagged per institution
  2. **Upcoming Maturity:** FDRs maturing within 90 days, sorted by urgency
  3. **Renewal History:** All renewal submissions with original-to-new mapping
  4. **Missing Documents:** FDRs without uploaded documents or verified bank records
- **CSV export** on every report tab — one-click download with date-stamped filenames

**Where to demo:** Admin Dashboard (overview tab with charts), Reports page (switch tabs, click Export CSV)

---

### 9. Audit Trail and Access Control
**Requirement:** Maintain traceable records of submissions, verification results, changes, approvals and actions taken.

**What we built:**
- **Audit Log page** tracking every action: login, FDR submission, status changes, bank verifications, flagging, document downloads, release request reviews, maturity scans
- Each log entry records: timestamp, user, role, action, entity type, entity ID, details (JSON), IP address
- **Filterable** by action type and entity type
- **CSV export** of audit logs
- **Paginated** (50 per page) with total count
- **Scrutiny Observations:** Admins can add categorized notes on any FDR — General, Document Issue, Amount Discrepancy, Compliance, Follow-up Required. Each observation records who wrote it and when. Authors can delete their own observations.
- **Role-based access control** with 5 roles:

| Role | Access Level |
|------|-------------|
| Institution | Own FDRs, submit new, request release, view notifications |
| AICTE Admin | All FDRs, review, verify, flag, reports, audit log |
| Verifier | All FDRs, verify, add observations |
| Approver | Approve/reject FDRs and release requests |
| Super Admin | Everything + alert settings + manual maturity scan |

**Where to demo:** Audit Log page (filter by action, export CSV), FDR Detail → Scrutiny Observations section

---

### 10. System Integration and Data Security
**Requirement:** Support authorized integration with existing systems and protect confidential financial information.

**What we built:**
- **Mock Bank API Integration:** Demonstrates how the system can integrate with external bank verification services. One-click automated verification with realistic response patterns.
- **AES-256-GCM encryption at rest** for sensitive fields: FDR number, bank name, branch name, document URL, document name. Uses authenticated encryption with random IVs — each encrypted value is unique even for the same input.
- **Graceful degradation:** Encryption is optional (controlled by `ENCRYPTION_KEY` env var). Existing plaintext data works alongside encrypted data.
- **Security layers:**
  - Helmet.js security headers
  - CORS whitelist (only configured origins)
  - Rate limiting: 10 login attempts per 15 minutes, 100 API requests per minute
  - JWT authentication with 24-hour expiry
  - bcrypt password hashing (10 rounds)
  - File upload validation (type + size)
  - Authenticated static file serving (documents)

**Where to demo:** FDR Detail → "Verify via Bank API" button, explain encryption is transparent (data looks normal to users, encrypted in DB)

---

## Tech Stack — Why Each Choice

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | **React.js** | Component-based, fast rendering, huge ecosystem |
| Styling | **Tailwind CSS** | Utility-first, rapid prototyping, no custom CSS files needed |
| Build Tool | **Vite** | Instant hot reload, faster than Webpack |
| Charts | **Recharts** | React-native charting, responsive, interactive tooltips |
| Backend | **Node.js + Express** | Non-blocking I/O, perfect for API servers, JavaScript full-stack |
| Database | **PostgreSQL** | ACID-compliant, strong data integrity for financial records, JSON support |
| Auth | **JWT + bcrypt** | Stateless auth (scalable), industry-standard password hashing |
| File Upload | **Multer** | Battle-tested file upload middleware for Express |
| Encryption | **AES-256-GCM** (Node.js crypto) | Authenticated encryption, no external dependencies, government-grade |
| Email | **Nodemailer** | Standard Node.js email library, supports all SMTP providers |
| Scheduler | **node-cron** | Lightweight cron-like scheduling, no external service needed |
| Security | **Helmet.js + express-rate-limit** | OWASP-recommended headers, brute-force protection |

---

## What Makes This Prototype Unique

Most FDR management approaches rely on spreadsheets, email chains, and manual follow-ups. Here's what sets our solution apart:

### 1. Dual-Mode Bank Verification (Manual + API)
Most systems only support manual data entry for verification. We built **two verification paths** — admins can enter bank-confirmed details manually OR trigger an automated bank API call with one click. The system then shows a **field-by-field comparison grid** with instant visual match/mismatch indicators. This means a verifier can process an FDR in seconds instead of cross-checking documents by hand. In production, the API mode plugs directly into bank open banking interfaces (HDFC, SBI, ICICI, etc.) with zero code changes.

### 2. Submitted vs. Verified Data Separation
The system **clearly distinguishes** between what the institution claims and what the bank confirms. Every verification record stores both sets of data side-by-side. This is critical for regulatory work — you can always trace whether a piece of information came from the institution or was independently confirmed by the bank.

### 3. Self-Healing Alert System with Configurable Thresholds
Unlike hardcoded reminder systems, our alert engine is **fully configurable from the UI** — super admins can add, remove, enable, or disable thresholds (e.g., alert at 90 days, 45 days, 7 days) without touching any code. The scheduler automatically picks up changes. It also **self-escalates** — if an institution ignores a maturity warning for 30 days or a verification sits pending for 14 days, the system automatically escalates to super admins without anyone having to remember to follow up.

### 4. Scrutiny Observations — Informal Audit Layer
Beyond the formal audit trail (which logs system actions automatically), we added **scrutiny observations** — a way for admins to leave categorized notes on any FDR. This fills a gap that formal status changes can't: "I called the bank, waiting for callback" or "Document looks altered, need physical copy." These observations create an informal but traceable review history that persists across officer changes.

### 5. Complete Renewal Chain Tracking
When an institution renews an FDR, the new submission is **linked to the original** via a database reference. The UI shows cross-links in both directions ("Renewal of FDR-2024-001" and "Renewed as RNW-2025-003"). The Reports page has a dedicated renewal history view. This means you can trace any instrument back through its entire lifecycle — original → renewal → re-renewal — without searching through documents.

### 6. Field-Level Encryption for Financial Data
We don't just encrypt the database connection — we encrypt **individual sensitive fields** (FDR numbers, bank names, document paths) using AES-256-GCM with unique random IVs per value. Even if someone gains direct database access, the financial data is unreadable without the encryption key. The system transparently encrypts on write and decrypts on read — users never see the difference.

### 7. Missing Documents Detection
Instead of manually checking which institutions haven't submitted documents, the system **automatically identifies** FDRs that are missing either an uploaded FDR certificate or a completed bank verification. This is surfaced as a dedicated report tab that admins can export and act on — turning a manual audit into a one-click report.

### 8. Release Workflow with Compliance Checklist
Release/refund requests aren't just a button click — institutions must **acknowledge compliance conditions** (all approval conditions fulfilled, no pending requirements, minimum period completed, etc.) before submitting. This creates a digital record of compliance acknowledgment that protects both the institution and AICTE, replacing paper-based undertaking letters.

### 9. Role Granularity Beyond Admin/User
Instead of a simple admin/user split, we implemented **5 distinct roles** mirroring real AICTE organizational structure — Institution, AICTE Admin, Verifier, Approver, and Super Admin. Each role sees exactly what they need. A verifier can verify FDRs but can't approve them. An approver can approve but can't configure system alerts. This enforces separation of duties, which is critical for financial regulatory systems.

### 10. Real-Time Dashboard with Actionable Intelligence
The admin dashboard isn't just numbers — it's **prioritized by urgency**. Expiring FDRs are sorted by days remaining, matured FDRs by days overdue, pending verifications by wait time. The charts give instant visual distribution. Every item is clickable. The dashboard answers "what needs my attention right now?" in under 3 seconds.

### 11. Explainable FDR Risk Scoring Engine
The portal goes beyond individual warning flags by computing a **combined, weighted risk score** for every FDR in real time. Eight distinct signals are evaluated — bank verification mismatches, manual flags, missing documents, overdue verifications, amount mismatches, matured FDRs awaiting action, scrutiny observations, and expiring-but-unverified FDRs — and each contributes a point weight to a total score. Records are classified as **Low (0–30), Medium (31–60), or High Risk (61+)**. Critically, the system doesn't just show a number: it generates a **human-readable explanation** listing every contributing factor, its point weight, and its specific detail (e.g. "Discrepancy: amount submitted ₹25,00,000 but bank confirms ₹24,50,000"). A dedicated **Risk Queue page** ranks all active FDRs by score so reviewers know exactly where to focus. The dashboard's Overview tab shows a high-risk banner when any FDRs cross the threshold, and each FDR Detail page surfaces the risk panel inline so the reviewing officer never has to navigate elsewhere to understand why a record was prioritized. This turns reactive flagging into proactive, evidence-based triage.

---

## Quick Answers for Judge Questions

**Q: How does the system handle bank verification?**
A: Two ways. Admins can manually enter bank-confirmed details — the system shows a side-by-side comparison highlighting matches and mismatches. Or they can click "Verify via Bank API" which simulates calling the bank's verification service. In production, this would connect to actual bank APIs (like the ones offered by HDFC, SBI, etc.) via their open banking interfaces.

**Q: What happens when an FDR is about to mature?**
A: A daily cron job scans all approved FDRs against configurable thresholds (default: 60, 30, 15, 7 days). Notifications are sent to institutions and visible in-app. If the institution doesn't submit a renewal within 30 days of maturity, the case is escalated to super admins.

**Q: How do you ensure data security for financial records?**
A: Three layers. First, sensitive fields (FDR numbers, bank names, document paths) are encrypted at rest using AES-256-GCM with authenticated encryption. Second, all API endpoints are protected by JWT authentication and role-based access control. Third, we use Helmet.js security headers, CORS whitelisting, rate limiting, and file upload validation.

**Q: Can different AICTE officials have different access levels?**
A: Yes. We have 5 roles — Institution (own data only), AICTE Admin (full review access), Verifier (verification-focused), Approver (approve/reject authority), and Super Admin (system configuration including alert thresholds). Each role sees only what they need.

**Q: How is the audit trail maintained?**
A: Every significant action is logged automatically via middleware — who did what, to which entity, when, from what IP, with what details. The audit log is filterable and exportable as CSV. Additionally, admins can add scrutiny observations (categorized notes) on any FDR for informal review tracking.

**Q: What about the renewal process?**
A: When an FDR is expiring or matured, the institution sees a "Submit Renewal FDR" button. The new FDR is linked to the original via a `renewal_of` reference. Both the original and renewal show cross-links. The Reports page has a dedicated Renewal History tab showing all renewals with their status.

**Q: How would this integrate with existing AICTE systems?**
A: The portal exposes a RESTful API that can be consumed by any existing system. The mock bank API integration demonstrates the pattern for connecting to external services. In production, we would integrate with AICTE's existing approval portal via API and connect to bank verification services (NPCI, individual bank APIs) for automated FDR validation.

**Q: What measurable improvements does this system provide?**
A: (1) Record accuracy — single source of truth vs. fragmented spreadsheets. (2) Verification turnaround — automated bank API cuts manual verification from days to seconds. (3) Renewal monitoring — zero-effort tracking vs. manual diary/calendar systems. (4) Reduction in manual effort — automated alerts, reports, and status tracking replace email chains. (5) Visibility — real-time dashboard shows pending cases, overdue items, and flagged records at a glance.

---

## Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| AICTE Admin | admin@aicte.gov.in | demo123 |
| Verifier | verifier@aicte.gov.in | demo123 |
| Approver | approver@aicte.gov.in | demo123 |
| Super Admin | superadmin@aicte.gov.in | demo123 |
| VIT (Institution) | vit@institution.in | demo123 |
| SRM (Institution) | srm@institution.in | demo123 |
| JNTU (Institution) | jntu@institution.in | demo123 |
| CUSAT (Institution) | cusat@institution.in | demo123 |
| BITS (Institution) | bits@institution.in | demo123 |
| Manipal (Institution) | manipal@institution.in | demo123 |

---

## Demo Flow (Suggested Order)

1. **Login as admin** (admin@aicte.gov.in) → Show dashboard with charts and stat cards
2. **Show All FDR Submissions** → Filter by status, search by institution
3. **Open a verified FDR** (VIT) → Show bank verification comparison grid
4. **Open the flagged FDR** (Manipal) → Show mismatch highlighting and scrutiny observations
5. **Show Reports** → Switch tabs, click CSV export
6. **Show Audit Log** → Filter by action type, export
7. **Show Alert Settings** → Toggle thresholds, explain scheduler
8. **Login as institution** (vit@institution.in) → Show institution dashboard
9. **Open an FDR** → Show progress tracker, timeline, verification status
10. **Show Notifications page** → Unread filtering, FDR links
