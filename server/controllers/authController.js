const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { logAuditEvent } = require('../middleware/auditLogger');

const register = async (req, res) => {
  const { name, email, password, role, aicte_id, institution_name, address, region, contact_person, phone } = req.body;

  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) return res.status(400).json({ message: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 10);
    const userResult = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [name, email, hashed, role]
    );
    const user = userResult.rows[0];

    if (role === 'institution') {
      await pool.query(
        'INSERT INTO institutions (user_id, aicte_id, institution_name, address, region, contact_person, phone) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [user.id, aicte_id, institution_name, address, region, contact_person, phone]
      );
    }

    await logAuditEvent(user.id, 'user_registered', 'user', user.id, { role, email }, req.ip);

    res.status(201).json({ message: 'Registered successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(400).json({ message: 'Invalid credentials.' });

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials.' });

    let institutionData = null;
    if (user.role === 'institution') {
      const inst = await pool.query('SELECT * FROM institutions WHERE user_id = $1', [user.id]);
      institutionData = inst.rows[0];
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, institution_id: institutionData?.id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    await logAuditEvent(user.id, 'user_login', 'user', user.id, { email }, req.ip);

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      institution: institutionData,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getProfile = async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [req.user.id]);
    const user = result.rows[0];

    let institution = null;
    if (user.role === 'institution') {
      const inst = await pool.query('SELECT * FROM institutions WHERE user_id = $1', [user.id]);
      institution = inst.rows[0];
    }

    res.json({ user, institution });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { register, login, getProfile };
