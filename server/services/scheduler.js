const cron = require('node-cron');
const pool = require('../config/db');
const { sendEmail } = require('./emailService');

const scanMaturityDates = async () => {
  console.log('[SCHEDULER] Running maturity date scan...');
  try {
    const configs = await pool.query(
      "SELECT * FROM alert_configurations WHERE is_active = TRUE AND alert_type LIKE 'maturity%' ORDER BY days_before DESC"
    );

    for (const config of configs.rows) {
      const notifType = `${config.alert_type}_${config.days_before}`;

      const fdrs = await pool.query(
        `SELECT f.id, f.submission_id, f.maturity_date, f.deposit_amount, f.institution_id,
                i.institution_name, u.id as user_id, u.email, u.name
         FROM fdr_submissions f
         JOIN institutions i ON f.institution_id = i.id
         JOIN users u ON i.user_id = u.id
         WHERE f.status = 'approved'
           AND f.maturity_date IS NOT NULL
           AND f.maturity_date <= CURRENT_DATE + make_interval(days => $1)
           AND f.maturity_date > CURRENT_DATE
           AND NOT EXISTS (
             SELECT 1 FROM notifications n
             WHERE n.fdr_id = f.id
               AND n.notification_type = $2
               AND n.created_at > CURRENT_DATE - INTERVAL '1 day'
           )`,
        [config.days_before, notifType]
      );

      for (const fdr of fdrs.rows) {
        const daysLeft = Math.ceil((new Date(fdr.maturity_date) - new Date()) / (1000 * 60 * 60 * 24));
        const instMessage = `Your FDR ${fdr.submission_id} (₹${parseFloat(fdr.deposit_amount).toLocaleString()}) will mature in ${daysLeft} days on ${new Date(fdr.maturity_date).toLocaleDateString()}. Please arrange for renewal.`;

        await pool.query(
          'INSERT INTO notifications (user_id, message, fdr_id, notification_type) VALUES ($1, $2, $3, $4)',
          [fdr.user_id, instMessage, fdr.id, notifType]
        );

        const admins = await pool.query(
          "SELECT id, email FROM users WHERE role IN ('aicte_admin', 'approver', 'super_admin')"
        );
        for (const admin of admins.rows) {
          await pool.query(
            'INSERT INTO notifications (user_id, message, fdr_id, notification_type) VALUES ($1, $2, $3, $4)',
            [admin.id, `FDR ${fdr.submission_id} from ${fdr.institution_name} matures in ${daysLeft} days.`, fdr.id, notifType]
          );
        }

        await sendEmail(
          fdr.email,
          `AICTE FDR Portal: FDR ${fdr.submission_id} Maturity Alert`,
          `<p>Dear ${fdr.name},</p>
          <p>Your FDR <strong>${fdr.submission_id}</strong> with deposit amount
          ₹${parseFloat(fdr.deposit_amount).toLocaleString()} will mature on
          <strong>${new Date(fdr.maturity_date).toLocaleDateString()}</strong>
          (${daysLeft} days remaining).</p>
          <p>Please log in to the AICTE FDR Portal and arrange for renewal if required.</p>
          <p>— AICTE FDR Portal</p>`
        );
      }
    }

    await escalateOverdueItems();
    console.log('[SCHEDULER] Maturity scan complete.');
  } catch (err) {
    console.error('[SCHEDULER-ERROR]', err);
  }
};

const escalateOverdueItems = async () => {
  try {
    const overduePending = await pool.query(
      `SELECT f.id, f.submission_id, f.institution_id,
              i.institution_name,
              CURRENT_DATE - f.submitted_at::date as days_pending
       FROM fdr_submissions f
       JOIN institutions i ON f.institution_id = i.id
       WHERE f.status IN ('submitted', 'under_review')
         AND f.submitted_at < CURRENT_DATE - INTERVAL '14 days'
         AND NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.fdr_id = f.id
             AND n.notification_type = 'escalation_pending'
             AND n.created_at > CURRENT_DATE - INTERVAL '7 days'
         )`
    );

    const superAdmins = await pool.query(
      "SELECT id, email FROM users WHERE role IN ('super_admin', 'approver')"
    );

    for (const fdr of overduePending.rows) {
      for (const admin of superAdmins.rows) {
        await pool.query(
          'INSERT INTO notifications (user_id, message, fdr_id, notification_type, escalation_level) VALUES ($1, $2, $3, $4, $5)',
          [admin.id,
           `ESCALATION: FDR ${fdr.submission_id} from ${fdr.institution_name} has been pending verification for ${fdr.days_pending} days.`,
           fdr.id, 'escalation_pending', 1]
        );
        await sendEmail(
          admin.email,
          `ESCALATION: Overdue Verification — ${fdr.submission_id}`,
          `<p>FDR <strong>${fdr.submission_id}</strong> from <strong>${fdr.institution_name}</strong> has been pending verification for <strong>${fdr.days_pending} days</strong>. Immediate attention required.</p>`
        );
      }
    }

    const overdueMatured = await pool.query(
      `SELECT f.id, f.submission_id, f.institution_id,
              i.institution_name, u.id as user_id, u.email,
              CURRENT_DATE - f.maturity_date::date as days_overdue
       FROM fdr_submissions f
       JOIN institutions i ON f.institution_id = i.id
       JOIN users u ON i.user_id = u.id
       WHERE f.status = 'approved'
         AND f.maturity_date < CURRENT_DATE - INTERVAL '30 days'
         AND NOT EXISTS (SELECT 1 FROM fdr_submissions r WHERE r.renewal_of = f.id)
         AND NOT EXISTS (
           SELECT 1 FROM notifications n
           WHERE n.fdr_id = f.id
             AND n.notification_type = 'escalation_matured'
             AND n.created_at > CURRENT_DATE - INTERVAL '7 days'
         )`
    );

    for (const fdr of overdueMatured.rows) {
      for (const admin of superAdmins.rows) {
        await pool.query(
          'INSERT INTO notifications (user_id, message, fdr_id, notification_type, escalation_level) VALUES ($1, $2, $3, $4, $5)',
          [admin.id,
           `ESCALATION: Matured FDR ${fdr.submission_id} from ${fdr.institution_name} — ${fdr.days_overdue} days overdue with no renewal submitted.`,
           fdr.id, 'escalation_matured', 2]
        );
      }
      await pool.query(
        'INSERT INTO notifications (user_id, message, fdr_id, notification_type, escalation_level) VALUES ($1, $2, $3, $4, $5)',
        [fdr.user_id,
         `URGENT: Your FDR ${fdr.submission_id} matured ${fdr.days_overdue} days ago and no renewal has been submitted. Please take immediate action.`,
         fdr.id, 'escalation_matured', 2]
      );
    }
  } catch (err) {
    console.error('[ESCALATION-ERROR]', err);
  }
};

const startScheduler = () => {
  cron.schedule('0 8 * * *', scanMaturityDates);
  setTimeout(scanMaturityDates, 10000);
  console.log('[SCHEDULER] Maturity scanner initialized — runs daily at 8:00 AM');
};

module.exports = { startScheduler, scanMaturityDates };
