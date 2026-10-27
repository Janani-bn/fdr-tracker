const pool = require('../config/db');
const { decryptFields } = require('../utils/encryption');

const SENSITIVE_FIELDS = ['fdr_number', 'bank_name', 'branch_name'];

const submitVerification = async (req, res) => {
  const { fdr_id } = req.params;
  const {
    verification_status, verified_amount, verified_bank_name, verified_branch,
    verified_maturity_date, verified_deposit_date, verified_fdr_number,
    verification_reference, verification_method, discrepancies,
  } = req.body;

  try {
    const fdr = await pool.query('SELECT * FROM fdr_submissions WHERE id = $1', [fdr_id]);
    if (fdr.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    const result = await pool.query(
      `INSERT INTO bank_verifications
        (fdr_id, verification_status, verified_amount, verified_bank_name, verified_branch,
         verified_maturity_date, verified_deposit_date, verified_fdr_number,
         verified_by, verification_reference, verification_method, discrepancies, verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW()) RETURNING *`,
      [fdr_id, verification_status, verified_amount || null, verified_bank_name || null,
       verified_branch || null, verified_maturity_date || null, verified_deposit_date || null,
       verified_fdr_number || null, req.user.id, verification_reference || null,
       verification_method || null, discrepancies || null]
    );

    if (verification_status === 'mismatch' || verification_status === 'failed') {
      const flagReason = discrepancies || `Bank verification: ${verification_status}`;
      await pool.query(
        'UPDATE fdr_submissions SET is_flagged=TRUE, flag_reason=$1, updated_at=NOW() WHERE id=$2',
        [flagReason, fdr_id]
      );
    }

    const inst = await pool.query(
      'SELECT u.id FROM users u JOIN institutions i ON i.user_id = u.id WHERE i.id = $1',
      [fdr.rows[0].institution_id]
    );
    if (inst.rows.length > 0) {
      const msg = verification_status === 'verified'
        ? `Your FDR ${fdr.rows[0].submission_id} has been verified by the bank.`
        : `Bank verification for your FDR ${fdr.rows[0].submission_id} found issues: ${discrepancies || verification_status}`;
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [inst.rows[0].id, msg, fdr_id]
      );
    }

    await req.audit('bank_verification', 'fdr', parseInt(fdr_id), {
      verification_status,
      verification_reference,
      verification_method,
    });

    res.status(201).json({ message: 'Bank verification recorded.', verification: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getVerification = async (req, res) => {
  const { fdr_id } = req.params;
  try {
    const result = await pool.query(
      `SELECT bv.*, u.name as verified_by_name
       FROM bank_verifications bv
       LEFT JOIN users u ON bv.verified_by = u.id
       WHERE bv.fdr_id = $1
       ORDER BY bv.created_at DESC`,
      [fdr_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { submitVerification, getVerification };
