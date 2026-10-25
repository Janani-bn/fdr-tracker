const pool = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const { encrypt, decryptFields, decryptRows } = require('../utils/encryption');

const SENSITIVE_FIELDS = ['fdr_number', 'bank_name', 'branch_name', 'document_url', 'document_name'];

const submitFDR = async (req, res) => {
  const { fdr_number, bank_name, branch_name, deposit_amount, deposit_date, maturity_date, purpose, renewal_of } = req.body;
  const institution_id = req.user.institution_id;

  if (!institution_id) return res.status(400).json({ message: 'Institution profile not found.' });

  if (!fdr_number || !bank_name || !deposit_amount || !deposit_date || !purpose) {
    return res.status(400).json({ message: 'FDR number, bank name, deposit amount, deposit date, and purpose are required.' });
  }
  if (isNaN(parseFloat(deposit_amount)) || parseFloat(deposit_amount) <= 0) {
    return res.status(400).json({ message: 'Deposit amount must be a positive number.' });
  }
  if (maturity_date) {
    const dep = new Date(deposit_date);
    const mat = new Date(maturity_date);
    if (isNaN(dep.getTime()) || isNaN(mat.getTime())) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }
    if (mat <= dep) {
      return res.status(400).json({ message: 'Maturity date must be after the deposit date.' });
    }
  }

  try {
    const submission_id = (renewal_of ? 'RNW-' : 'FDR-') + Date.now() + '-' + uuidv4().slice(0, 6).toUpperCase();
    const document_url = req.file ? `/uploads/${req.file.filename}` : null;
    const document_name = req.file ? req.file.originalname : null;

    const enc_fdr_number = encrypt(fdr_number);
    const enc_bank_name = encrypt(bank_name);
    const enc_branch_name = encrypt(branch_name);
    const enc_document_url = encrypt(document_url);
    const enc_document_name = encrypt(document_name);

    const result = await pool.query(
      `INSERT INTO fdr_submissions
        (institution_id, submission_id, fdr_number, bank_name, branch_name, deposit_amount, deposit_date, maturity_date, purpose, document_url, document_name, renewal_of)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [institution_id, submission_id, enc_fdr_number, enc_bank_name, enc_branch_name, deposit_amount, deposit_date, maturity_date || null, purpose, enc_document_url, enc_document_name, renewal_of || null]
    );

    const fdr = result.rows[0];

    await pool.query(
      'INSERT INTO status_history (fdr_id, status, changed_by, remarks) VALUES ($1,$2,$3,$4)',
      [fdr.id, 'submitted', req.user.id, renewal_of ? 'Renewal FDR submitted by institution' : 'FDR submitted by institution']
    );

    const admins = await pool.query("SELECT id FROM users WHERE role IN ('aicte_admin', 'verifier', 'approver', 'super_admin')");
    for (const admin of admins.rows) {
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [admin.id, renewal_of ? `Renewal FDR submitted: ${submission_id}` : `New FDR submission received: ${submission_id}`, fdr.id]
      );
    }

    await req.audit('fdr_submitted', 'fdr', fdr.id, {
      submission_id, fdr_number, bank_name, deposit_amount, renewal_of: renewal_of || null,
    });

    res.status(201).json({ message: renewal_of ? 'Renewal FDR submitted successfully.' : 'FDR submitted successfully.', fdr });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getMyFDRs = async (req, res) => {
  const institution_id = req.user.institution_id;
  try {
    const result = await pool.query(
      `SELECT f.*, i.institution_name, i.aicte_id
       FROM fdr_submissions f
       JOIN institutions i ON f.institution_id = i.id
       WHERE f.institution_id = $1
       ORDER BY f.submitted_at DESC`,
      [institution_id]
    );
    res.json(decryptRows(result.rows, SENSITIVE_FIELDS));
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const getFDRById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT f.*,
              i.institution_name, i.aicte_id, i.region, i.contact_person,
              CASE
                WHEN f.status IN ('refunded') THEN 'released'
                WHEN f.status IN ('submitted','under_review') THEN 'pending_verification'
                WHEN f.status = 'rejected' THEN 'rejected'
                WHEN f.status = 'refund_initiated' THEN 'refund_initiated'
                WHEN f.maturity_date IS NULL THEN 'active'
                WHEN f.maturity_date < CURRENT_DATE THEN 'matured'
                WHEN f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring'
                ELSE 'active'
              END as validity_status,
              r.submission_id as renewed_from_id,
              (SELECT submission_id FROM fdr_submissions WHERE renewal_of = f.id LIMIT 1) as renewed_by_id
       FROM fdr_submissions f
       JOIN institutions i ON f.institution_id = i.id
       LEFT JOIN fdr_submissions r ON f.renewal_of = r.id
       WHERE f.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    const fdr = decryptFields(result.rows[0], SENSITIVE_FIELDS);
    if (req.user.role === 'institution' && fdr.institution_id !== req.user.institution_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const history = await pool.query(
      `SELECT sh.*, u.name as officer_name
       FROM status_history sh
       JOIN users u ON sh.changed_by = u.id
       WHERE sh.fdr_id = $1
       ORDER BY sh.changed_at ASC`,
      [id]
    );

    const verifications = await pool.query(
      `SELECT bv.*, u.name as verified_by_name
       FROM bank_verifications bv
       LEFT JOIN users u ON bv.verified_by = u.id
       WHERE bv.fdr_id = $1
       ORDER BY bv.created_at DESC`,
      [id]
    );

    const releaseRequests = await pool.query(
      `SELECT rr.*, u.name as reviewed_by_name
       FROM release_requests rr
       LEFT JOIN users u ON rr.reviewed_by = u.id
       WHERE rr.fdr_id = $1
       ORDER BY rr.created_at DESC`,
      [id]
    );

    res.json({
      fdr,
      history: history.rows,
      verifications: verifications.rows,
      releaseRequests: releaseRequests.rows,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const downloadDocument = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM fdr_submissions WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    const fdr = decryptFields(result.rows[0], SENSITIVE_FIELDS);
    if (req.user.role === 'institution' && fdr.institution_id !== req.user.institution_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    if (!fdr.document_url) return res.status(404).json({ message: 'No document uploaded.' });

    const filepath = path.join(__dirname, '..', fdr.document_url);
    if (!fs.existsSync(filepath)) return res.status(404).json({ message: 'File not found on server.' });

    await req.audit('document_download', 'fdr', parseInt(id), { document_name: fdr.document_name });

    res.sendFile(filepath);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getNotifications = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const markNotificationsRead = async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
    res.json({ message: 'Notifications marked as read.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { submitFDR, getMyFDRs, getFDRById, downloadDocument, getNotifications, markNotificationsRead };
