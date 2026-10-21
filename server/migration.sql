-- Run this against your fdr_portal database:
-- psql fdr_portal < server/migration.sql

ALTER TABLE fdr_submissions ADD COLUMN IF NOT EXISTS renewal_of INTEGER REFERENCES fdr_submissions(id);
ALTER TABLE fdr_submissions ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN DEFAULT FALSE;
ALTER TABLE fdr_submissions ADD COLUMN IF NOT EXISTS flag_reason TEXT;
