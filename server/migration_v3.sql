-- Migration V3: Scrutiny observations
-- Run: psql -U postgres -d fdr_portal -f server/migration_v3.sql

CREATE TABLE IF NOT EXISTS scrutiny_observations (
  id SERIAL PRIMARY KEY,
  fdr_id INTEGER REFERENCES fdr_submissions(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  observation TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'general',
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_scrutiny_fdr ON scrutiny_observations(fdr_id);
