const pool = require('../config/db');

const logAuditEvent = async (userId, action, entityType, entityId, details, ipAddress) => {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, action, entityType, entityId, JSON.stringify(details || {}), ipAddress]
    );
  } catch (err) {
    console.error('[AUDIT-ERROR]', err.message);
  }
};

const auditMiddleware = (req, res, next) => {
  req.audit = (action, entityType, entityId, details) => {
    const ip = req.ip || req.connection?.remoteAddress;
    return logAuditEvent(req.user?.id, action, entityType, entityId, details, ip);
  };
  next();
};

module.exports = { logAuditEvent, auditMiddleware };
