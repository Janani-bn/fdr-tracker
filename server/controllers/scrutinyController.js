const pool = require('../config/db');

const getObservations = async (req, res) => {
  const { fdr_id } = req.params;
  try {
    const result = await pool.query(
      `SELECT so.*, u.name as author_name, u.role as author_role
       FROM scrutiny_observations so
       JOIN users u ON so.user_id = u.id
       WHERE so.fdr_id = $1
       ORDER BY so.created_at DESC`,
      [fdr_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const addObservation = async (req, res) => {
  const { fdr_id } = req.params;
  const { observation, category } = req.body;
  if (!observation || !observation.trim()) {
    return res.status(400).json({ message: 'Observation text is required.' });
  }
  try {
    const fdr = await pool.query('SELECT id FROM fdr_submissions WHERE id = $1', [fdr_id]);
    if (fdr.rows.length === 0) return res.status(404).json({ message: 'FDR not found.' });

    const result = await pool.query(
      'INSERT INTO scrutiny_observations (fdr_id, user_id, observation, category) VALUES ($1,$2,$3,$4) RETURNING *',
      [fdr_id, req.user.id, observation.trim(), category || 'general']
    );
    await req.audit('scrutiny_observation_added', 'fdr', parseInt(fdr_id), { category: category || 'general' });
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const deleteObservation = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM scrutiny_observations WHERE id=$1 AND user_id=$2 RETURNING *',
      [id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Observation not found or not yours.' });
    await req.audit('scrutiny_observation_deleted', 'fdr', result.rows[0].fdr_id, {});
    res.json({ message: 'Observation deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getObservations, addObservation, deleteObservation };
