-- Migration V2: High-priority feature additions
-- Run: psql fdr_portal < server/migration_v2.sql

-- 1. Comprehensive Audit Trail
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- 2. Release/Refund Requests (institution-initiated)
CREATE TABLE IF NOT EXISTS release_requests (
  id SERIAL PRIMARY KEY,
  fdr_id INTEGER REFERENCES fdr_submissions(id) ON DELETE CASCADE,
  institution_id INTEGER REFERENCES institutions(id),
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('release', 'refund')),
  reason TEXT NOT NULL,
  conditions_met JSONB DEFAULT '[]',
  supporting_document_url VARCHAR(500),
  supporting_document_name VARCHAR(255),
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected')),
  admin_remarks TEXT,
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_release_requests_fdr ON release_requests(fdr_id);
CREATE INDEX IF NOT EXISTS idx_release_requests_institution ON release_requests(institution_id);
CREATE INDEX IF NOT EXISTS idx_release_requests_status ON release_requests(status);

-- 3. Bank Verifications
CREATE TABLE IF NOT EXISTS bank_verifications (
  id SERIAL PRIMARY KEY,
  fdr_id INTEGER REFERENCES fdr_submissions(id) ON DELETE CASCADE,
  verification_status VARCHAR(30) DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'verified', 'failed', 'mismatch')
  ),
  verified_amount DECIMAL(15,2),
  verified_bank_name VARCHAR(255),
  verified_branch VARCHAR(255),
  verified_maturity_date DATE,
  verified_deposit_date DATE,
  verified_fdr_number VARCHAR(255),
  verified_by INTEGER REFERENCES users(id),
  verification_reference VARCHAR(255),
  verification_method VARCHAR(100),
  discrepancies TEXT,
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bank_verifications_fdr ON bank_verifications(fdr_id);

-- 4. Granular Roles (add verifier, approver, super_admin)
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('institution', 'aicte_admin', 'verifier', 'approver', 'super_admin'));

-- 5. Alert Configurations (configurable thresholds)
CREATE TABLE IF NOT EXISTS alert_configurations (
  id SERIAL PRIMARY KEY,
  alert_type VARCHAR(50) NOT NULL,
  days_before INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO alert_configurations (alert_type, days_before) VALUES
  ('maturity_warning', 60),
  ('maturity_warning', 30),
  ('maturity_warning', 15),
  ('maturity_critical', 7),
  ('verification_pending', 7),
  ('verification_overdue', 14);

-- 6. Extend notifications for escalation
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS escalation_level INTEGER DEFAULT 0;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS notification_type VARCHAR(50) DEFAULT 'general';
