const pool = require('../config/db');
const { decryptFields } = require('../utils/encryption');

const RELEASE_SENSITIVE_FIELDS = ['fdr_number', 'bank_name'];

const submitReleaseRequest = async (req, res) => {
  const { fdr_id, request_type, reason, conditions_met } = req.body;
  const institution_id = req.user.institution_id;

  if (!institution_id) return res.status(400).json({ message: 'Institution profile not found.' });

  try {
    const fdr = await pool.query(
      'SELECT * FROM fdr_submissions WHERE id = $1 AND institution_id = $2',
      [fdr_id, institution_id]
    );
    if (fdr.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    if (fdr.rows[0].status !== 'approved') {
      return res.status(400).json({ message: 'Release requests can only be made for approved FDRs.' });
    }

    const existing = await pool.query(
      "SELECT id FROM release_requests WHERE fdr_id = $1 AND status IN ('pending', 'under_review')",
      [fdr_id]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'A release request is already pending for this FDR.' });
    }

    const docUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const docName = req.file ? req.file.originalname : null;

    const result = await pool.query(
      `INSERT INTO release_requests
        (fdr_id, institution_id, request_type, reason, conditions_met, supporting_document_url, supporting_document_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [fdr_id, institution_id, request_type, reason, JSON.stringify(conditions_met || []), docUrl, docName]
    );

    const admins = await pool.query(
      "SELECT id FROM users WHERE role IN ('aicte_admin', 'approver', 'super_admin')"
    );
    for (const admin of admins.rows) {
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [admin.id, `New ${request_type} request for FDR ${fdr.rows[0].submission_id} from institution`, fdr_id]
      );
    }

    await req.audit('release_request_submitted', 'release_request', result.rows[0].id, { request_type, fdr_id: parseInt(fdr_id) });

    res.status(201).json({ message: 'Release request submitted successfully.', request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getMyReleaseRequests = async (req, res) => {
  const institution_id = req.user.institution_id;
  try {
    const result = await pool.query(
      `SELECT rr.*, f.submission_id, f.fdr_number, f.deposit_amount
       FROM release_requests rr
       JOIN fdr_submissions f ON rr.fdr_id = f.id
       WHERE rr.institution_id = $1
       ORDER BY rr.created_at DESC`,
      [institution_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const getReleaseRequestsByFDR = async (req, res) => {
  const { fdr_id } = req.params;
  try {
    const result = await pool.query(
      `SELECT rr.*, u.name as reviewed_by_name
       FROM release_requests rr
       LEFT JOIN users u ON rr.reviewed_by = u.id
       WHERE rr.fdr_id = $1
       ORDER BY rr.created_at DESC`,
      [fdr_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const getAllReleaseRequests = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT rr.*, f.submission_id, f.fdr_number, f.deposit_amount, f.bank_name,
              i.institution_name, i.aicte_id
       FROM release_requests rr
       JOIN fdr_submissions f ON rr.fdr_id = f.id
       JOIN institutions i ON rr.institution_id = i.id
       ORDER BY
         CASE rr.status WHEN 'pending' THEN 0 WHEN 'under_review' THEN 1 ELSE 2 END,
         rr.created_at DESC`
    );
    res.json(result.rows.map(r => decryptFields(r, RELEASE_SENSITIVE_FIELDS)));
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const reviewReleaseRequest = async (req, res) => {
  const { id } = req.params;
  const { status, admin_remarks } = req.body;

  if (!['under_review', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status.' });
  }

  try {
    const rr = await pool.query('SELECT * FROM release_requests WHERE id = $1', [id]);
    if (rr.rows.length === 0) return res.status(404).json({ message: 'Request not found.' });

    if (['approved', 'rejected'].includes(rr.rows[0].status)) {
      return res.status(400).json({ message: `Request has already been ${rr.rows[0].status} and cannot be modified.` });
    }

    await pool.query(
      'UPDATE release_requests SET status=$1, admin_remarks=$2, reviewed_by=$3, reviewed_at=NOW() WHERE id=$4',
      [status, admin_remarks || null, req.user.id, id]
    );

    if (status === 'approved') {
      const fdrId = rr.rows[0].fdr_id;
      await pool.query(
        "UPDATE fdr_submissions SET status='refund_initiated', assigned_officer=$1, updated_at=NOW() WHERE id=$2",
        [req.user.id, fdrId]
      );
      await pool.query(
        'INSERT INTO status_history (fdr_id, status, changed_by, remarks) VALUES ($1, $2, $3, $4)',
        [fdrId, 'refund_initiated', req.user.id, `Release request approved: ${admin_remarks || ''}`]
      );
    }

    const inst = await pool.query(
      'SELECT u.id FROM users u JOIN institutions i ON i.user_id = u.id WHERE i.id = $1',
      [rr.rows[0].institution_id]
    );
    if (inst.rows.length > 0) {
      const statusMsg = status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'is now under review';
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [inst.rows[0].id, `Your ${rr.rows[0].request_type} request has been ${statusMsg}. ${admin_remarks || ''}`, rr.rows[0].fdr_id]
      );
    }

    await req.audit('release_request_reviewed', 'release_request', parseInt(id), { status, admin_remarks });

    res.json({ message: `Request ${status}.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { submitReleaseRequest, getMyReleaseRequests, getReleaseRequestsByFDR, getAllReleaseRequests, reviewReleaseRequest };
