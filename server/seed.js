require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seed() {
  console.log('Seeding database with demo data...\n');

  const hashedPassword = await bcrypt.hash('demo123', 10);

  // --- USERS ---
  const users = [
    { name: 'Dr. Rajesh Kumar', email: 'admin@aicte.gov.in', role: 'aicte_admin' },
    { name: 'Priya Sharma', email: 'verifier@aicte.gov.in', role: 'verifier' },
    { name: 'Amit Patel', email: 'approver@aicte.gov.in', role: 'approver' },
    { name: 'Sanjay Mehta', email: 'superadmin@aicte.gov.in', role: 'super_admin' },
    { name: 'Prof. Venkatesh R', email: 'vit@institution.in', role: 'institution' },
    { name: 'Dr. Ananya Iyer', email: 'srm@institution.in', role: 'institution' },
    { name: 'Dr. Suresh Reddy', email: 'jntu@institution.in', role: 'institution' },
    { name: 'Prof. Meera Nair', email: 'cusat@institution.in', role: 'institution' },
    { name: 'Dr. Ravi Shankar', email: 'bits@institution.in', role: 'institution' },
    { name: 'Prof. Kavitha Das', email: 'manipal@institution.in', role: 'institution' },
  ];

  const userIds = {};
  for (const u of users) {
    const res = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1,$2,$3,$4) RETURNING id',
      [u.name, u.email, hashedPassword, u.role]
    );
    userIds[u.email] = res.rows[0].id;
  }
  console.log(`Created ${users.length} users (password: demo123 for all)`);

  // --- INSTITUTIONS ---
  const institutions = [
    { email: 'vit@institution.in', aicte_id: 'AICTE-TN-2024-001', name: 'Vellore Institute of Technology', address: 'Vellore, Tamil Nadu 632014', region: 'South', contact: 'Prof. Venkatesh R', phone: '9876543210' },
    { email: 'srm@institution.in', aicte_id: 'AICTE-TN-2024-002', name: 'SRM Institute of Science and Technology', address: 'Kattankulathur, Chennai, Tamil Nadu 603203', region: 'South', contact: 'Dr. Ananya Iyer', phone: '9876543211' },
    { email: 'jntu@institution.in', aicte_id: 'AICTE-AP-2024-003', name: 'JNTU Hyderabad', address: 'Kukatpally, Hyderabad, Telangana 500085', region: 'South', contact: 'Dr. Suresh Reddy', phone: '9876543212' },
    { email: 'cusat@institution.in', aicte_id: 'AICTE-KL-2024-004', name: 'Cochin University of Science and Technology', address: 'Kochi, Kerala 682022', region: 'South', contact: 'Prof. Meera Nair', phone: '9876543213' },
    { email: 'bits@institution.in', aicte_id: 'AICTE-RJ-2024-005', name: 'BITS Pilani', address: 'Vidya Vihar, Pilani, Rajasthan 333031', region: 'West', contact: 'Dr. Ravi Shankar', phone: '9876543214' },
    { email: 'manipal@institution.in', aicte_id: 'AICTE-KA-2024-006', name: 'Manipal Institute of Technology', address: 'Manipal, Karnataka 576104', region: 'South', contact: 'Prof. Kavitha Das', phone: '9876543215' },
  ];

  const instIds = {};
  for (const i of institutions) {
    const res = await pool.query(
      'INSERT INTO institutions (user_id, aicte_id, institution_name, address, region, contact_person, phone) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
      [userIds[i.email], i.aicte_id, i.name, i.address, i.region, i.contact, i.phone]
    );
    instIds[i.aicte_id] = res.rows[0].id;
  }
  console.log(`Created ${institutions.length} institutions`);

  // --- FDR SUBMISSIONS ---
  const adminId = userIds['admin@aicte.gov.in'];
  const approverId = userIds['approver@aicte.gov.in'];
  const verifierId = userIds['verifier@aicte.gov.in'];

  const fdrs = [
    // VIT - 3 FDRs
    { inst: 'AICTE-TN-2024-001', sid: 'FDR-2024-VIT001', fdr: 'HDFC-FD-90001', bank: 'HDFC Bank', branch: 'Vellore Main', amount: 2500000, dep: '2024-06-15', mat: '2026-06-15', purpose: 'New Institution Approval', status: 'approved' },
    { inst: 'AICTE-TN-2024-001', sid: 'FDR-2024-VIT002', fdr: 'HDFC-FD-90002', bank: 'HDFC Bank', branch: 'Vellore Main', amount: 1500000, dep: '2025-01-10', mat: '2026-11-10', purpose: 'New Course Approval', status: 'approved' },
    { inst: 'AICTE-TN-2024-001', sid: 'FDR-2025-VIT003', fdr: 'HDFC-FD-90003', bank: 'HDFC Bank', branch: 'Vellore Main', amount: 1000000, dep: '2025-08-01', mat: '2026-11-01', purpose: 'Intake Increase', status: 'under_review' },

    // SRM - 3 FDRs
    { inst: 'AICTE-TN-2024-002', sid: 'FDR-2024-SRM001', fdr: 'SBI-FD-80001', bank: 'State Bank of India', branch: 'Kattankulathur', amount: 5000000, dep: '2024-03-20', mat: '2026-03-20', purpose: 'New Institution Approval', status: 'approved' },
    { inst: 'AICTE-TN-2024-002', sid: 'FDR-2024-SRM002', fdr: 'SBI-FD-80002', bank: 'State Bank of India', branch: 'Kattankulathur', amount: 2000000, dep: '2025-04-15', mat: '2027-04-15', purpose: 'Extension of Approval', status: 'approved' },
    { inst: 'AICTE-TN-2024-002', sid: 'FDR-2025-SRM003', fdr: 'SBI-FD-80003', bank: 'State Bank of India', branch: 'Chennai T Nagar', amount: 1500000, dep: '2026-09-01', mat: '2028-09-01', purpose: 'New Course Approval', status: 'submitted' },

    // JNTU - 2 FDRs
    { inst: 'AICTE-AP-2024-003', sid: 'FDR-2024-JNTU01', fdr: 'BOB-FD-70001', bank: 'Bank of Baroda', branch: 'Kukatpally', amount: 3000000, dep: '2024-08-10', mat: '2026-08-10', purpose: 'New Institution Approval', status: 'approved' },
    { inst: 'AICTE-AP-2024-003', sid: 'FDR-2025-JNTU02', fdr: 'BOB-FD-70002', bank: 'Bank of Baroda', branch: 'Kukatpally', amount: 2000000, dep: '2025-06-01', mat: '2027-06-01', purpose: 'Intake Increase', status: 'approved' },

    // CUSAT - 2 FDRs (one expiring soon)
    { inst: 'AICTE-KL-2024-004', sid: 'FDR-2024-CUS001', fdr: 'FED-FD-60001', bank: 'Federal Bank', branch: 'Kochi MG Road', amount: 1800000, dep: '2024-11-15', mat: '2026-11-15', purpose: 'New Course Approval', status: 'approved' },
    { inst: 'AICTE-KL-2024-004', sid: 'FDR-2025-CUS002', fdr: 'FED-FD-60002', bank: 'Federal Bank', branch: 'Kochi MG Road', amount: 1200000, dep: '2025-05-20', mat: '2027-05-20', purpose: 'Extension of Approval', status: 'under_review' },

    // BITS - 2 FDRs (one refunded)
    { inst: 'AICTE-RJ-2024-005', sid: 'FDR-2024-BIT001', fdr: 'ICICI-FD-50001', bank: 'ICICI Bank', branch: 'Pilani', amount: 4000000, dep: '2023-07-01', mat: '2025-07-01', purpose: 'New Institution Approval', status: 'refunded' },
    { inst: 'AICTE-RJ-2024-005', sid: 'FDR-2025-BIT002', fdr: 'ICICI-FD-50002', bank: 'ICICI Bank', branch: 'Pilani', amount: 3500000, dep: '2025-07-01', mat: '2027-07-01', purpose: 'New Institution Approval', status: 'approved', renewal_of_sid: 'FDR-2024-BIT001' },

    // Manipal - 2 FDRs (one rejected, one flagged)
    { inst: 'AICTE-KA-2024-006', sid: 'FDR-2024-MAN001', fdr: 'AXIS-FD-40001', bank: 'Axis Bank', branch: 'Manipal', amount: 2200000, dep: '2025-02-01', mat: '2027-02-01', purpose: 'New Course Approval', status: 'rejected' },
    { inst: 'AICTE-KA-2024-006', sid: 'FDR-2025-MAN002', fdr: 'AXIS-FD-40002', bank: 'Axis Bank', branch: 'Udupi', amount: 2500000, dep: '2025-09-15', mat: '2027-09-15', purpose: 'New Course Approval', status: 'approved', flagged: true, flag_reason: 'Amount mismatch detected during bank verification — institution submitted ₹25,00,000 but bank confirms ₹24,50,000' },
  ];

  const fdrIds = {};
  for (const f of fdrs) {
    const renewalOf = f.renewal_of_sid ? fdrIds[f.renewal_of_sid] : null;
    const res = await pool.query(
      `INSERT INTO fdr_submissions
        (institution_id, submission_id, fdr_number, bank_name, branch_name, deposit_amount,
         deposit_date, maturity_date, purpose, status, renewal_of, is_flagged, flag_reason,
         rejection_reason, admin_remarks, assigned_officer, submitted_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
      [
        instIds[f.inst], f.sid, f.fdr, f.bank, f.branch, f.amount,
        f.dep, f.mat, f.purpose, f.status, renewalOf,
        f.flagged || false, f.flag_reason || null,
        f.status === 'rejected' ? 'Incomplete documentation — FDR certificate copy is illegible and bank details do not match AICTE records.' : null,
        f.status === 'approved' ? 'All documents verified. FDR details confirmed with issuing bank.' : null,
        ['approved', 'under_review', 'rejected', 'refunded'].includes(f.status) ? adminId : null,
        f.dep, new Date().toISOString(),
      ]
    );
    fdrIds[f.sid] = res.rows[0].id;
  }
  console.log(`Created ${fdrs.length} FDR submissions`);

  // --- STATUS HISTORY ---
  const historyEntries = [];

  for (const f of fdrs) {
    const fdrId = fdrIds[f.sid];
    const instEmail = institutions.find(i => i.aicte_id === f.inst).email;

    historyEntries.push({ fdr: fdrId, status: 'submitted', by: userIds[instEmail], remarks: 'FDR submitted by institution', date: f.dep });

    if (['under_review', 'approved', 'rejected', 'refund_initiated', 'refunded'].includes(f.status)) {
      const d = new Date(f.dep);
      d.setDate(d.getDate() + 3);
      historyEntries.push({ fdr: fdrId, status: 'under_review', by: adminId, remarks: 'Assigned for review', date: d.toISOString().split('T')[0] });
    }
    if (['approved', 'refund_initiated', 'refunded'].includes(f.status)) {
      const d = new Date(f.dep);
      d.setDate(d.getDate() + 7);
      historyEntries.push({ fdr: fdrId, status: 'approved', by: approverId, remarks: 'FDR verified and approved. All documents in order.', date: d.toISOString().split('T')[0] });
    }
    if (f.status === 'rejected') {
      const d = new Date(f.dep);
      d.setDate(d.getDate() + 5);
      historyEntries.push({ fdr: fdrId, status: 'rejected', by: adminId, remarks: 'Incomplete documentation — FDR certificate copy is illegible.', date: d.toISOString().split('T')[0] });
    }
    if (['refund_initiated', 'refunded'].includes(f.status)) {
      const d = new Date(f.dep);
      d.setDate(d.getDate() + 200);
      historyEntries.push({ fdr: fdrId, status: 'refund_initiated', by: approverId, remarks: 'Refund approved by competent authority.', date: d.toISOString().split('T')[0] });
    }
    if (f.status === 'refunded') {
      const d = new Date(f.dep);
      d.setDate(d.getDate() + 215);
      historyEntries.push({ fdr: fdrId, status: 'refunded', by: adminId, remarks: 'Refund processed successfully. Amount credited to institution account.', date: d.toISOString().split('T')[0] });
    }
  }

  for (const h of historyEntries) {
    await pool.query(
      'INSERT INTO status_history (fdr_id, status, changed_by, remarks, changed_at) VALUES ($1,$2,$3,$4,$5)',
      [h.fdr, h.status, h.by, h.remarks, h.date]
    );
  }
  console.log(`Created ${historyEntries.length} status history entries`);

  // --- BANK VERIFICATIONS ---
  const verifications = [
    { sid: 'FDR-2024-VIT001', status: 'verified', method: 'bank_portal', ref: 'HDFC-VER-2024-1001' },
    { sid: 'FDR-2024-VIT002', status: 'verified', method: 'bank_letter', ref: 'HDFC-VER-2025-1002' },
    { sid: 'FDR-2024-SRM001', status: 'verified', method: 'bank_api', ref: 'BANK-API-SBI2024A' },
    { sid: 'FDR-2024-SRM002', status: 'verified', method: 'manual', ref: 'SBI-MAN-2025-001' },
    { sid: 'FDR-2024-JNTU01', status: 'verified', method: 'bank_portal', ref: 'BOB-VER-2024-3001' },
    { sid: 'FDR-2025-JNTU02', status: 'verified', method: 'bank_api', ref: 'BANK-API-BOB2025A' },
    { sid: 'FDR-2024-CUS001', status: 'verified', method: 'phone', ref: 'FED-PHONE-2024-001' },
    { sid: 'FDR-2025-BIT002', status: 'verified', method: 'bank_api', ref: 'BANK-API-ICICI25A' },
    { sid: 'FDR-2025-MAN002', status: 'mismatch', method: 'bank_api', ref: 'BANK-API-AXIS25A',
      discrepancy: 'Amount mismatch: institution submitted ₹25,00,000 but bank reports ₹24,50,000. Branch name also differs.' },
  ];

  for (const v of verifications) {
    const fdrId = fdrIds[v.sid];
    const fdr = fdrs.find(f => f.sid === v.sid);
    const verifiedAmount = v.status === 'mismatch' ? fdr.amount - 50000 : fdr.amount;
    await pool.query(
      `INSERT INTO bank_verifications
        (fdr_id, verification_status, verified_amount, verified_bank_name, verified_branch,
         verified_maturity_date, verified_deposit_date, verified_fdr_number,
         verified_by, verification_reference, verification_method, discrepancies, verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())`,
      [
        fdrId, v.status, verifiedAmount, fdr.bank,
        v.status === 'mismatch' ? fdr.branch + ' Branch' : fdr.branch,
        fdr.mat, fdr.dep, fdr.fdr,
        verifierId, v.ref, v.method, v.discrepancy || null,
      ]
    );
  }
  console.log(`Created ${verifications.length} bank verifications`);

  // --- RELEASE REQUESTS ---
  const releaseReqs = [
    { sid: 'FDR-2024-BIT001', type: 'refund', reason: 'Institution has completed the mandatory deposit period. All approval conditions fulfilled. Requesting full refund of security deposit.', status: 'approved', remarks: 'Refund approved. All conditions verified and met.' },
    { sid: 'FDR-2024-VIT001', type: 'release', reason: 'Requesting partial release of security deposit. Institution has maintained deposit for over 2 years with clean compliance record.', status: 'pending', remarks: null },
    { sid: 'FDR-2024-SRM001', type: 'refund', reason: 'FDR maturity approaching. Institution requests refund upon maturity as all conditions have been met.', status: 'under_review', remarks: null },
  ];

  for (const rr of releaseReqs) {
    const fdrId = fdrIds[rr.sid];
    const fdr = fdrs.find(f => f.sid === rr.sid);
    const instId = instIds[fdr.inst];
    await pool.query(
      `INSERT INTO release_requests
        (fdr_id, institution_id, request_type, reason, conditions_met, status, admin_remarks,
         reviewed_by, reviewed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        fdrId, instId, rr.type, rr.reason,
        JSON.stringify(['All approval conditions have been fulfilled', 'No pending compliance requirements', 'Minimum deposit period has been completed']),
        rr.status, rr.remarks,
        rr.status !== 'pending' ? approverId : null,
        rr.status !== 'pending' ? new Date() : null,
      ]
    );
  }
  console.log(`Created ${releaseReqs.length} release requests`);

  // --- SCRUTINY OBSERVATIONS ---
  const observations = [
    { sid: 'FDR-2025-MAN002', user: 'admin@aicte.gov.in', obs: 'Amount discrepancy flagged by bank API verification. Contacted institution for clarification — awaiting response.', cat: 'amount_discrepancy' },
    { sid: 'FDR-2025-MAN002', user: 'verifier@aicte.gov.in', obs: 'Institution provided updated bank statement showing ₹25,00,000. Possible data entry error at bank end. Re-verification recommended.', cat: 'follow_up' },
    { sid: 'FDR-2024-MAN001', user: 'admin@aicte.gov.in', obs: 'FDR certificate copy submitted is partially illegible. Scan quality too low to verify bank seal and signature.', cat: 'document_issue' },
    { sid: 'FDR-2025-SRM003', user: 'verifier@aicte.gov.in', obs: 'New submission received. Documents appear complete. Proceeding with bank verification.', cat: 'general' },
    { sid: 'FDR-2024-VIT001', user: 'admin@aicte.gov.in', obs: 'Institution has requested partial release. Compliance record is clean. Forwarding to approver for decision.', cat: 'follow_up' },
    { sid: 'FDR-2024-CUS001', user: 'verifier@aicte.gov.in', obs: 'FDR maturity approaching in November 2026. Reminder sent to institution about renewal requirement.', cat: 'compliance' },
  ];

  for (const o of observations) {
    await pool.query(
      'INSERT INTO scrutiny_observations (fdr_id, user_id, observation, category) VALUES ($1,$2,$3,$4)',
      [fdrIds[o.sid], userIds[o.user], o.obs, o.cat]
    );
  }
  console.log(`Created ${observations.length} scrutiny observations`);

  // --- NOTIFICATIONS ---
  const notifs = [];

  for (const f of fdrs) {
    const instEmail = institutions.find(i => i.aicte_id === f.inst).email;
    const fdrId = fdrIds[f.sid];

    if (f.status === 'approved') {
      notifs.push({ user: userIds[instEmail], msg: `Your FDR ${f.sid} has been approved.`, fdr: fdrId, read: true });
    }
    if (f.status === 'rejected') {
      notifs.push({ user: userIds[instEmail], msg: `Your FDR ${f.sid} has been rejected. Reason: Incomplete documentation.`, fdr: fdrId, read: false });
    }
    if (f.status === 'refunded') {
      notifs.push({ user: userIds[instEmail], msg: `Refund completed for FDR ${f.sid}. Amount credited to your account.`, fdr: fdrId, read: true });
    }
    if (f.flagged) {
      notifs.push({ user: userIds[instEmail], msg: `Your FDR ${f.sid} has been flagged for discrepancy: ${f.flag_reason}`, fdr: fdrId, read: false });
    }
  }

  // Admin notifications for new submissions
  for (const f of fdrs.filter(f => f.status === 'submitted')) {
    notifs.push({ user: adminId, msg: `New FDR submission received: ${f.sid}`, fdr: fdrIds[f.sid], read: false });
    notifs.push({ user: verifierId, msg: `New FDR submission received: ${f.sid}`, fdr: fdrIds[f.sid], read: false });
  }

  // Maturity warnings
  notifs.push({ user: userIds['cusat@institution.in'], msg: `Your FDR FDR-2024-CUS001 is maturing on 2026-11-15. Please submit a renewal or contact AICTE.`, fdr: fdrIds['FDR-2024-CUS001'], read: false });
  notifs.push({ user: adminId, msg: `FDR FDR-2024-CUS001 (CUSAT) is expiring within 30 days. Renewal or action required.`, fdr: fdrIds['FDR-2024-CUS001'], read: false });

  for (const n of notifs) {
    await pool.query(
      'INSERT INTO notifications (user_id, message, fdr_id, is_read) VALUES ($1,$2,$3,$4)',
      [n.user, n.msg, n.fdr, n.read]
    );
  }
  console.log(`Created ${notifs.length} notifications`);

  // --- AUDIT LOGS ---
  const auditEntries = [
    { user: adminId, action: 'user_login', entity: 'user', eid: adminId, details: { email: 'admin@aicte.gov.in' } },
    { user: verifierId, action: 'user_login', entity: 'user', eid: verifierId, details: { email: 'verifier@aicte.gov.in' } },
    { user: adminId, action: 'fdr_status_update', entity: 'fdr', eid: fdrIds['FDR-2024-VIT001'], details: { from: 'under_review', to: 'approved' } },
    { user: approverId, action: 'fdr_status_update', entity: 'fdr', eid: fdrIds['FDR-2024-SRM001'], details: { from: 'under_review', to: 'approved' } },
    { user: verifierId, action: 'bank_verification', entity: 'fdr', eid: fdrIds['FDR-2024-VIT001'], details: { verification_status: 'verified', method: 'bank_portal' } },
    { user: verifierId, action: 'bank_verification', entity: 'fdr', eid: fdrIds['FDR-2025-MAN002'], details: { verification_status: 'mismatch', method: 'bank_api' } },
    { user: adminId, action: 'fdr_flagged', entity: 'fdr', eid: fdrIds['FDR-2025-MAN002'], details: { flag_reason: 'Amount mismatch detected during bank verification' } },
    { user: adminId, action: 'fdr_status_update', entity: 'fdr', eid: fdrIds['FDR-2024-MAN001'], details: { from: 'under_review', to: 'rejected' } },
    { user: adminId, action: 'release_request_reviewed', entity: 'release_request', eid: 1, details: { status: 'approved' } },
    { user: adminId, action: 'trigger_maturity_scan', entity: 'system', eid: null, details: {} },
    { user: adminId, action: 'document_download', entity: 'fdr', eid: fdrIds['FDR-2024-SRM001'], details: { document_name: 'SRM_FDR_Certificate.pdf' } },
    { user: verifierId, action: 'scrutiny_observation_added', entity: 'fdr', eid: fdrIds['FDR-2025-MAN002'], details: { category: 'amount_discrepancy' } },
  ];

  for (const a of auditEntries) {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES ($1,$2,$3,$4,$5,$6)',
      [a.user, a.action, a.entity, a.eid, JSON.stringify(a.details), '192.168.1.' + Math.floor(Math.random() * 254 + 1)]
    );
  }
  console.log(`Created ${auditEntries.length} audit log entries`);

  console.log('\n--- SEED COMPLETE ---');
  console.log('\nDemo login credentials (password: demo123 for all):');
  console.log('  Admin:       admin@aicte.gov.in');
  console.log('  Verifier:    verifier@aicte.gov.in');
  console.log('  Approver:    approver@aicte.gov.in');
  console.log('  Super Admin: superadmin@aicte.gov.in');
  console.log('  VIT:         vit@institution.in');
  console.log('  SRM:         srm@institution.in');
  console.log('  JNTU:        jntu@institution.in');
  console.log('  CUSAT:       cusat@institution.in');
  console.log('  BITS:        bits@institution.in');
  console.log('  Manipal:     manipal@institution.in');
}

seed()
  .then(() => process.exit(0))
  .catch(err => { console.error('Seed failed:', err); process.exit(1); });
