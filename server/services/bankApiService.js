const pool = require('../config/db');
const { decryptFields } = require('../utils/encryption');

const SENSITIVE_FIELDS = ['fdr_number', 'bank_name', 'branch_name', 'document_url', 'document_name'];

const simulateBankResponse = (fdr) => {
  const rand = Math.random();

  if (rand < 0.7) {
    return {
      status: 'verified',
      verified_fdr_number: fdr.fdr_number,
      verified_amount: parseFloat(fdr.deposit_amount),
      verified_bank_name: fdr.bank_name,
      verified_branch: fdr.branch_name,
      verified_deposit_date: fdr.deposit_date,
      verified_maturity_date: fdr.maturity_date,
      discrepancies: null,
    };
  }

  if (rand < 0.9) {
    const amountDiff = parseFloat(fdr.deposit_amount) + (Math.random() > 0.5 ? 5000 : -5000);
    return {
      status: 'mismatch',
      verified_fdr_number: fdr.fdr_number,
      verified_amount: amountDiff,
      verified_bank_name: fdr.bank_name,
      verified_branch: fdr.branch_name,
      verified_deposit_date: fdr.deposit_date,
      verified_maturity_date: fdr.maturity_date,
      discrepancies: `Amount mismatch: institution submitted ₹${fdr.deposit_amount}, bank reports ₹${amountDiff}`,
    };
  }

  return {
    status: 'failed',
    verified_fdr_number: null,
    verified_amount: null,
    verified_bank_name: null,
    verified_branch: null,
    verified_deposit_date: null,
    verified_maturity_date: null,
    discrepancies: 'Bank API could not locate FDR with the provided details.',
  };
};

const verifyViaBank = async (fdrId, userId) => {
  const fdrResult = await pool.query('SELECT * FROM fdr_submissions WHERE id = $1', [fdrId]);
  if (fdrResult.rows.length === 0) throw new Error('FDR not found.');

  const fdr = decryptFields(fdrResult.rows[0], SENSITIVE_FIELDS);
  const bankResponse = simulateBankResponse(fdr);

  const result = await pool.query(
    `INSERT INTO bank_verifications
      (fdr_id, verification_status, verified_amount, verified_bank_name, verified_branch,
       verified_maturity_date, verified_deposit_date, verified_fdr_number,
       verified_by, verification_reference, verification_method, discrepancies, verified_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW()) RETURNING *`,
    [
      fdrId, bankResponse.status, bankResponse.verified_amount,
      bankResponse.verified_bank_name, bankResponse.verified_branch,
      bankResponse.verified_maturity_date, bankResponse.verified_deposit_date,
      bankResponse.verified_fdr_number, userId,
      'BANK-API-' + Date.now().toString(36).toUpperCase(),
      'bank_api',
      bankResponse.discrepancies,
    ]
  );

  if (bankResponse.status === 'mismatch' || bankResponse.status === 'failed') {
    const flagReason = bankResponse.discrepancies || `Bank API verification: ${bankResponse.status}`;
    await pool.query(
      'UPDATE fdr_submissions SET is_flagged=TRUE, flag_reason=$1, updated_at=NOW() WHERE id=$2',
      [flagReason, fdrId]
    );
  }

  const inst = await pool.query(
    'SELECT u.id FROM users u JOIN institutions i ON i.user_id = u.id WHERE i.id = $1',
    [fdr.institution_id]
  );
  if (inst.rows.length > 0) {
    const msg = bankResponse.status === 'verified'
      ? `Your FDR ${fdr.submission_id} has been verified via bank API.`
      : `Bank API verification for FDR ${fdr.submission_id} found issues: ${bankResponse.discrepancies || bankResponse.status}`;
    await pool.query(
      'INSERT INTO notifications (user_id, message, fdr_id) VALUES ($1,$2,$3)',
      [inst.rows[0].id, msg, fdrId]
    );
  }

  return result.rows[0];
};

module.exports = { verifyViaBank };
