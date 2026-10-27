CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('institution', 'aicte_admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE institutions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  aicte_id VARCHAR(100) UNIQUE NOT NULL,
  institution_name VARCHAR(255) NOT NULL,
  address TEXT,
  region VARCHAR(100),
  contact_person VARCHAR(255),
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE fdr_submissions (
  id SERIAL PRIMARY KEY,
  institution_id INTEGER REFERENCES institutions(id) ON DELETE CASCADE,
  submission_id VARCHAR(100) UNIQUE NOT NULL,
  fdr_number VARCHAR(255) NOT NULL,
  bank_name VARCHAR(255) NOT NULL,
  branch_name VARCHAR(255),
  deposit_amount DECIMAL(15,2) NOT NULL,
  deposit_date DATE NOT NULL,
  maturity_date DATE,
  purpose VARCHAR(255),
  document_url VARCHAR(500),
  document_name VARCHAR(255),
  status VARCHAR(50) DEFAULT 'submitted' CHECK (
    status IN ('submitted','under_review','approved','refund_initiated','refunded','rejected')
  ),
  rejection_reason TEXT,
  admin_remarks TEXT,
  assigned_officer INTEGER REFERENCES users(id),
  submitted_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE status_history (
  id SERIAL PRIMARY KEY,
  fdr_id INTEGER REFERENCES fdr_submissions(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  changed_by INTEGER REFERENCES users(id),
  remarks TEXT,
  changed_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  fdr_id INTEGER REFERENCES fdr_submissions(id),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_fdr_institution ON fdr_submissions(institution_id);
CREATE INDEX idx_fdr_status ON fdr_submissions(status);
CREATE INDEX idx_status_history_fdr ON status_history(fdr_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
