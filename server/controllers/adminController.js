const pool = require('../config/db');
const { decryptRows } = require('../utils/encryption');

const SENSITIVE_FIELDS = ['fdr_number', 'bank_name', 'branch_name', 'document_url', 'document_name'];

const VALIDITY_SQL = `
  CASE
    WHEN f.status IN ('refunded') THEN 'released'
    WHEN f.status IN ('submitted','under_review') THEN 'pending_verification'
    WHEN f.status = 'rejected' THEN 'rejected'
    WHEN f.status = 'refund_initiated' THEN 'refund_initiated'
    WHEN f.maturity_date IS NULL THEN 'active'
    WHEN f.maturity_date < CURRENT_DATE THEN 'matured'
    WHEN f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring'
    ELSE 'active'
  END
`;

const getAllFDRs = async (req, res) => {
  const { status, region, search, validity } = req.query;
  try {
    let query = `
      SELECT f.*, i.institution_name, i.aicte_id, i.region, i.contact_person, i.phone,
             ${VALIDITY_SQL} as validity_status,
             (SELECT bv.verification_status FROM bank_verifications bv WHERE bv.fdr_id = f.id ORDER BY bv.created_at DESC LIMIT 1) as bank_verification_status
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (status) { query += ` AND f.status = $${idx++}`; params.push(status); }
    if (region) { query += ` AND i.region = $${idx++}`; params.push(region); }
    if (search) {
      query += ` AND (i.institution_name ILIKE $${idx} OR i.aicte_id ILIKE $${idx} OR f.submission_id ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }
    if (validity === 'expiring') {
      query += ` AND f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' AND f.maturity_date > CURRENT_DATE AND f.status = 'approved'`;
    } else if (validity === 'matured') {
      query += ` AND f.maturity_date < CURRENT_DATE AND f.status = 'approved'`;
    } else if (validity === 'flagged') {
      query += ` AND f.is_flagged = TRUE`;
    } else if (validity === 'unverified') {
      query += ` AND NOT EXISTS (SELECT 1 FROM bank_verifications bv WHERE bv.fdr_id = f.id AND bv.verification_status = 'verified')`;
    }

    query += ' ORDER BY f.submitted_at DESC';
    const result = await pool.query(query, params);
    res.json(decryptRows(result.rows, SENSITIVE_FIELDS));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const updateFDRStatus = async (req, res) => {
  const { id } = req.params;
  const { status, remarks, rejection_reason } = req.body;

  const validTransitions = {
    submitted: ['under_review', 'rejected'],
    under_review: ['approved', 'rejected'],
    approved: ['refund_initiated'],
    refund_initiated: ['refunded'],
  };

  try {
    const current = await pool.query('SELECT * FROM fdr_submissions WHERE id = $1', [id]);
    if (current.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    const fdr = current.rows[0];
    const allowed = validTransitions[fdr.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Cannot move from '${fdr.status}' to '${status}'.` });
    }

    await pool.query(
      `UPDATE fdr_submissions
       SET status=$1, admin_remarks=$2, rejection_reason=$3, assigned_officer=$4, updated_at=NOW()
       WHERE id=$5`,
      [status, remarks || null, rejection_reason || null, req.user.id, id]
    );

    await pool.query(
      'INSERT INTO status_history (fdr_id, status, changed_by, remarks) VALUES ($1,$2,$3,$4)',
      [id, status, req.user.id, remarks || null]
    );

    const inst = await pool.query(
      `SELECT u.id FROM users u JOIN institutions i ON i.user_id = u.id WHERE i.id = $1`,
      [fdr.institution_id]
    );
    if (inst.rows.length > 0) {
      const messages = {
        under_review: `Your FDR ${fdr.submission_id} is now under review.`,
        approved: `Your FDR ${fdr.submission_id} has been approved.`,
        rejected: `Your FDR ${fdr.submission_id} has been rejected. Reason: ${rejection_reason || 'N/A'}`,
        refund_initiated: `Refund has been initiated for FDR ${fdr.submission_id}.`,
        refunded: `Refund completed for FDR ${fdr.submission_id}.`,
      };
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [inst.rows[0].id, messages[status], id]
      );
    }

    await req.audit('fdr_status_update', 'fdr', parseInt(id), { from: fdr.status, to: status, remarks });

    res.json({ message: `Status updated to '${status}'.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const flagFDR = async (req, res) => {
  const { id } = req.params;
  const { flag_reason } = req.body;
  try {
    await pool.query(
      'UPDATE fdr_submissions SET is_flagged=TRUE, flag_reason=$1, updated_at=NOW() WHERE id=$2',
      [flag_reason, id]
    );
    const fdr = await pool.query('SELECT * FROM fdr_submissions WHERE id=$1', [id]);
    const inst = await pool.query(
      'SELECT u.id FROM users u JOIN institutions i ON i.user_id=u.id WHERE i.id=$1',
      [fdr.rows[0].institution_id]
    );
    if (inst.rows.length > 0) {
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
        [inst.rows[0].id, `Your FDR ${fdr.rows[0].submission_id} has been flagged for discrepancy: ${flag_reason}`, id]
      );
    }

    await req.audit('fdr_flagged', 'fdr', parseInt(id), { flag_reason });

    res.json({ message: 'FDR flagged.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const unflagFDR = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('UPDATE fdr_submissions SET is_flagged=FALSE, flag_reason=NULL, updated_at=NOW() WHERE id=$1', [id]);
    await req.audit('fdr_unflagged', 'fdr', parseInt(id), {});
    res.json({ message: 'Flag removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status='submitted') AS submitted,
        COUNT(*) FILTER (WHERE status='under_review') AS under_review,
        COUNT(*) FILTER (WHERE status='approved') AS approved,
        COUNT(*) FILTER (WHERE status='refund_initiated') AS refund_initiated,
        COUNT(*) FILTER (WHERE status='refunded') AS refunded,
        COUNT(*) FILTER (WHERE status='rejected') AS rejected,
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE is_flagged=TRUE) AS flagged,
        COUNT(*) FILTER (WHERE maturity_date < CURRENT_DATE AND status='approved') AS matured,
        COUNT(*) FILTER (WHERE maturity_date <= CURRENT_DATE + INTERVAL '30 days' AND maturity_date > CURRENT_DATE AND status='approved') AS expiring_soon,
        COALESCE(SUM(deposit_amount) FILTER (WHERE status='approved'), 0) AS total_approved_amount,
        COALESCE(SUM(deposit_amount) FILTER (WHERE status='refunded'), 0) AS total_refunded_amount
      FROM fdr_submissions
    `);

    const recentActivity = await pool.query(`
      SELECT f.submission_id, f.status, f.updated_at, i.institution_name
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      ORDER BY f.updated_at DESC LIMIT 6
    `);

    const expiringFDRs = await pool.query(`
      SELECT f.id, f.submission_id, f.maturity_date, f.deposit_amount,
             f.maturity_date::date - CURRENT_DATE as days_until_maturity,
             i.institution_name, i.aicte_id
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE f.maturity_date <= CURRENT_DATE + INTERVAL '30 days'
        AND f.maturity_date > CURRENT_DATE
        AND f.status = 'approved'
      ORDER BY f.maturity_date ASC
    `);

    const maturedFDRs = await pool.query(`
      SELECT f.id, f.submission_id, f.maturity_date, f.deposit_amount,
             CURRENT_DATE - f.maturity_date::date as days_overdue,
             i.institution_name, i.aicte_id
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE f.maturity_date < CURRENT_DATE AND f.status = 'approved'
      ORDER BY f.maturity_date ASC LIMIT 10
    `);

    const pendingVerification = await pool.query(`
      SELECT f.id, f.submission_id, f.submitted_at, f.deposit_amount, f.status,
             CURRENT_DATE - f.submitted_at::date as days_pending,
             i.institution_name, i.aicte_id
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE f.status IN ('submitted','under_review')
      ORDER BY f.submitted_at ASC LIMIT 10
    `);

    const pendingReleaseRequests = await pool.query(`
      SELECT rr.id, rr.request_type, rr.status, rr.created_at,
             f.submission_id, f.deposit_amount,
             i.institution_name
      FROM release_requests rr
      JOIN fdr_submissions f ON rr.fdr_id = f.id
      JOIN institutions i ON rr.institution_id = i.id
      WHERE rr.status IN ('pending', 'under_review')
      ORDER BY rr.created_at ASC LIMIT 5
    `);

    res.json({
      stats: stats.rows[0],
      recentActivity: recentActivity.rows,
      expiringFDRs: expiringFDRs.rows,
      maturedFDRs: maturedFDRs.rows,
      pendingVerification: pendingVerification.rows,
      pendingReleaseRequests: pendingReleaseRequests.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getReports = async (req, res) => {
  try {
    const institutionWise = await pool.query(`
      SELECT i.institution_name, i.aicte_id, i.region,
             COUNT(f.id) as total,
             COUNT(f.id) FILTER (WHERE f.status='approved') as approved,
             COUNT(f.id) FILTER (WHERE f.status IN ('submitted','under_review')) as pending,
             COUNT(f.id) FILTER (WHERE f.status='refunded') as refunded,
             COUNT(f.id) FILTER (WHERE f.is_flagged=TRUE) as flagged,
             COALESCE(SUM(f.deposit_amount) FILTER (WHERE f.status='approved'),0) as active_amount,
             COUNT(f.id) FILTER (WHERE f.maturity_date < CURRENT_DATE AND f.status='approved') as matured,
             COUNT(f.id) FILTER (WHERE f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' AND f.maturity_date > CURRENT_DATE AND f.status='approved') as expiring
      FROM institutions i
      LEFT JOIN fdr_submissions f ON i.id = f.institution_id
      GROUP BY i.id, i.institution_name, i.aicte_id, i.region
      ORDER BY total DESC
    `);

    const upcomingMaturity = await pool.query(`
      SELECT f.id, f.submission_id, f.fdr_number, f.bank_name, f.deposit_amount,
             f.maturity_date, f.maturity_date::date - CURRENT_DATE as days_left,
             i.institution_name, i.aicte_id
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE f.maturity_date > CURRENT_DATE
        AND f.maturity_date <= CURRENT_DATE + INTERVAL '90 days'
        AND f.status = 'approved'
      ORDER BY f.maturity_date ASC
    `);

    const renewalHistory = await pool.query(`
      SELECT f.id, f.submission_id, f.status, f.deposit_amount, f.submitted_at,
             r.submission_id as renewed_from,
             i.institution_name, i.aicte_id
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      LEFT JOIN fdr_submissions r ON f.renewal_of = r.id
      WHERE f.renewal_of IS NOT NULL
      ORDER BY f.submitted_at DESC
    `);

    const missingDocuments = await pool.query(`
      SELECT f.id, f.submission_id, f.fdr_number, f.deposit_amount, f.status,
             i.institution_name, i.aicte_id,
             CASE WHEN f.document_url IS NULL THEN TRUE ELSE FALSE END as missing_fdr_doc,
             CASE WHEN NOT EXISTS (
               SELECT 1 FROM bank_verifications bv WHERE bv.fdr_id = f.id AND bv.verification_status = 'verified'
             ) THEN TRUE ELSE FALSE END as missing_bank_verification
      FROM fdr_submissions f
      JOIN institutions i ON f.institution_id = i.id
      WHERE f.document_url IS NULL
         OR NOT EXISTS (
           SELECT 1 FROM bank_verifications bv WHERE bv.fdr_id = f.id AND bv.verification_status = 'verified'
         )
      ORDER BY f.submitted_at DESC
    `);

    res.json({
      institutionWise: institutionWise.rows,
      upcomingMaturity: decryptRows(upcomingMaturity.rows, SENSITIVE_FIELDS),
      renewalHistory: renewalHistory.rows,
      missingDocuments: decryptRows(missingDocuments.rows, SENSITIVE_FIELDS),
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getAllFDRs, updateFDRStatus, flagFDR, unflagFDR, getDashboardStats, getReports };
