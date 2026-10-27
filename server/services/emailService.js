const nodemailer = require('nodemailer');

let transporter = null;

if (process.env.EMAIL_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

const sendEmail = async (to, subject, html) => {
  if (!transporter) {
    console.log(`[EMAIL-LOG] To: ${to} | Subject: ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@aicte-fdr.gov.in',
      to,
      subject,
      html,
    });
    console.log(`[EMAIL-SENT] To: ${to} | Subject: ${subject}`);
  } catch (err) {
    console.error('[EMAIL-ERROR]', err.message);
  }
};

module.exports = { sendEmail };
