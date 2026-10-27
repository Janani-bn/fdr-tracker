const pool = require('../config/db');

const getAuditLogs = async (req, res) => {
  const { entity_type, entity_id, user_id, action, limit = 100, offset = 0 } = req.query;
  try {
    let query = `
      SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (entity_type) { query += ` AND al.entity_type = $${idx++}`; params.push(entity_type); }
    if (entity_id) { query += ` AND al.entity_id = $${idx++}`; params.push(entity_id); }
    if (user_id) { query += ` AND al.user_id = $${idx++}`; params.push(user_id); }
    if (action) { query += ` AND al.action ILIKE $${idx++}`; params.push(`%${action}%`); }

    const countQuery = query.replace('SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role', 'SELECT COUNT(*)');
    const countResult = await pool.query(countQuery, params);

    query += ` ORDER BY al.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    res.json({ logs: result.rows, total: parseInt(countResult.rows[0].count) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getAuditLogs };
