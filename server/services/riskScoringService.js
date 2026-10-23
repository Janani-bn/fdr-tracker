const pool = require('../config/db');
const { decryptFields, decryptRows } = require('../utils/encryption');

const SENSITIVE_FIELDS = ['fdr_number', 'bank_name', 'branch_name'];

function computeRiskScore(fdr, bankFails, bankVerified, amountMismatch, observationCount, latestDiscrepancy) {
  const factors = [];
  let score = 0;

  if (bankFails > 0) {
    const pts = bankFails === 1 ? 35 : 35 + (bankFails - 1) * 10;
    factors.push({
      key: 'bank_verification_failed',
      label: 'Bank Verification Failed/Mismatch',
      points: pts,
      detail: latestDiscrepancy
        ? `Discrepancy: ${latestDiscrepancy}`
        : `${bankFails} failed verification attempt${bankFails > 1 ? 's' : ''}`,
    });
    score += pts;
  }

  if (fdr.is_flagged) {
    factors.push({
      key: 'manually_flagged',
      label: 'Manually Flagged by Officer',
      points: 25,
      detail: fdr.flag_reason || 'Flagged for discrepancy',
    });
    score += 25;
  }

  if (!fdr.document_url) {
    factors.push({
      key: 'missing_document',
      label: 'Missing FDR Document',
      points: 20,
      detail: 'No FDR certificate uploaded',
    });
    score += 20;
  }

  if (bankVerified === 0 && ['submitted', 'under_review', 'approved'].includes(fdr.status)) {
    const daysPending = fdr.days_pending || 0;
    if (daysPending > 30) {
      factors.push({
        key: 'overdue_verification',
        label: 'Overdue Bank Verification',
        points: 20,
        detail: `No bank verification after ${daysPending} days`,
      });
      score += 20;
    }
  }

  if (amountMismatch) {
    factors.push({
      key: 'amount_mismatch',
      label: 'Amount Mismatch Detected',
      points: 15,
      detail: 'Submitted amount differs from bank-verified amount',
    });
    score += 15;
  }

  if (fdr.validity_status === 'matured') {
    factors.push({
      key: 'matured_no_action',
      label: 'FDR Matured — No Action Taken',
      points: 15,
      detail: `Maturity date: ${new Date(fdr.maturity_date).toLocaleDateString('en-IN')}`,
    });
    score += 15;
  }

  if (observationCount > 0) {
    const pts = Math.min(observationCount * 5, 20);
    factors.push({
      key: 'scrutiny_observations',
      label: 'Scrutiny Observations Raised',
      points: pts,
      detail: `${observationCount} officer observation${observationCount > 1 ? 's' : ''} on record`,
    });
    score += pts;
  }

  if (fdr.validity_status === 'expiring' && bankVerified === 0) {
    factors.push({
      key: 'expiring_unverified',
      label: 'Expiring FDR Not Yet Verified',
      points: 10,
      detail: 'FDR is expiring within 30 days and has no bank verification',
    });
    score += 10;
  }

  const level = score >= 61 ? 'high' : score >= 31 ? 'medium' : 'low';

  return { score, level, factors };
}

async function getRiskForFDR(fdrId) {
  const result = await pool.query(
    `SELECT f.*,
            i.institution_name, i.aicte_id, i.region,
            CURRENT_DATE - f.submitted_at::date AS days_pending,
            CASE
              WHEN f.status IN ('refunded') THEN 'released'
              WHEN f.status IN ('submitted','under_review') THEN 'pending_verification'
              WHEN f.status = 'rejected' THEN 'rejected'
              WHEN f.status = 'refund_initiated' THEN 'refund_initiated'
              WHEN f.maturity_date IS NULL THEN 'active'
              WHEN f.maturity_date < CURRENT_DATE THEN 'matured'
              WHEN f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring'
              ELSE 'active'
            END AS validity_status
     FROM fdr_submissions f
     JOIN institutions i ON f.institution_id = i.id
     WHERE f.id = $1`,
    [fdrId]
  );
  if (result.rows.length === 0) return null;

  const fdr = decryptFields(result.rows[0], SENSITIVE_FIELDS);

  const [bvResult, obsResult] = await Promise.all([
    pool.query(
      `SELECT verification_status, verified_amount, discrepancies
       FROM bank_verifications
       WHERE fdr_id = $1
       ORDER BY created_at DESC`,
      [fdrId]
    ),
    pool.query('SELECT COUNT(*) AS cnt FROM scrutiny_observations WHERE fdr_id = $1', [fdrId]),
  ]);

  const verifications = bvResult.rows;
  const bankFails = verifications.filter(v => ['mismatch', 'failed'].includes(v.verification_status)).length;
  const bankVerified = verifications.filter(v => v.verification_status === 'verified').length;
  const latestDiscrepancy = verifications[0]?.discrepancies || null;

  const amountMismatch = verifications.some(v => {
    if (!v.verified_amount || !fdr.deposit_amount) return false;
    const diff = Math.abs(parseFloat(v.verified_amount) - parseFloat(fdr.deposit_amount));
    return diff > 0.01;
  });

  const observationCount = parseInt(obsResult.rows[0].cnt);
  const { score, level, factors } = computeRiskScore(
    fdr, bankFails, bankVerified, amountMismatch, observationCount, latestDiscrepancy
  );

  return { fdr, score, level, factors };
}

async function getRiskQueue() {
  const result = await pool.query(
    `SELECT f.*,
            i.institution_name, i.aicte_id, i.region,
            CURRENT_DATE - f.submitted_at::date AS days_pending,
            CASE
              WHEN f.status IN ('refunded') THEN 'released'
              WHEN f.status IN ('submitted','under_review') THEN 'pending_verification'
              WHEN f.status = 'rejected' THEN 'rejected'
              WHEN f.status = 'refund_initiated' THEN 'refund_initiated'
              WHEN f.maturity_date IS NULL THEN 'active'
              WHEN f.maturity_date < CURRENT_DATE THEN 'matured'
              WHEN f.maturity_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring'
              ELSE 'active'
            END AS validity_status,
            (SELECT COUNT(*) FROM bank_verifications bv
             WHERE bv.fdr_id = f.id AND bv.verification_status IN ('mismatch','failed')) AS bank_fail_count,
            (SELECT COUNT(*) FROM bank_verifications bv
             WHERE bv.fdr_id = f.id AND bv.verification_status = 'verified') AS bank_verified_count,
            (SELECT bv.discrepancies FROM bank_verifications bv
             WHERE bv.fdr_id = f.id ORDER BY bv.created_at DESC LIMIT 1) AS latest_discrepancy,
            (SELECT bv.verified_amount FROM bank_verifications bv
             WHERE bv.fdr_id = f.id ORDER BY bv.created_at DESC LIMIT 1) AS latest_verified_amount,
            (SELECT COUNT(*) FROM scrutiny_observations so WHERE so.fdr_id = f.id) AS observation_count
     FROM fdr_submissions f
     JOIN institutions i ON f.institution_id = i.id
     WHERE f.status NOT IN ('refunded', 'rejected')`
  );

  const rows = decryptRows(result.rows, SENSITIVE_FIELDS);

  const scored = rows.map(fdr => {
    const bankFails = parseInt(fdr.bank_fail_count) || 0;
    const bankVerified = parseInt(fdr.bank_verified_count) || 0;
    const observationCount = parseInt(fdr.observation_count) || 0;
    const latestDiscrepancy = fdr.latest_discrepancy || null;
    const amountMismatch = fdr.latest_verified_amount && fdr.deposit_amount
      ? Math.abs(parseFloat(fdr.latest_verified_amount) - parseFloat(fdr.deposit_amount)) > 0.01
      : false;

    const { score, level, factors } = computeRiskScore(
      fdr, bankFails, bankVerified, amountMismatch, observationCount, latestDiscrepancy
    );
    return { fdr, score, level, factors };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

module.exports = { getRiskForFDR, getRiskQueue };
