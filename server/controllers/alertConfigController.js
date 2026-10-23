const pool = require('../config/db');

const getAlertConfigs = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM alert_configurations ORDER BY alert_type, days_before DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const createAlertConfig = async (req, res) => {
  const { alert_type, days_before, is_active } = req.body;
  if (!alert_type || !days_before) {
    return res.status(400).json({ message: 'alert_type and days_before are required.' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO alert_configurations (alert_type, days_before, is_active) VALUES ($1, $2, $3) RETURNING *',
      [alert_type, days_before, is_active !== false]
    );
    await req.audit('alert_config_created', 'system', result.rows[0].id, { alert_type, days_before });
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const updateAlertConfig = async (req, res) => {
  const { id } = req.params;
  const { alert_type, days_before, is_active } = req.body;
  try {
    const result = await pool.query(
      'UPDATE alert_configurations SET alert_type=$1, days_before=$2, is_active=$3 WHERE id=$4 RETURNING *',
      [alert_type, days_before, is_active, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Config not found.' });
    await req.audit('alert_config_updated', 'system', parseInt(id), { alert_type, days_before, is_active });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const deleteAlertConfig = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM alert_configurations WHERE id=$1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Config not found.' });
    await req.audit('alert_config_deleted', 'system', parseInt(id), { alert_type: result.rows[0].alert_type });
    res.json({ message: 'Alert configuration deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getAlertConfigs, createAlertConfig, updateAlertConfig, deleteAlertConfig };
