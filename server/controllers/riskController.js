const { getRiskForFDR, getRiskQueue } = require('../services/riskScoringService');

const getFDRRisk = async (req, res) => {
  try {
    const result = await getRiskForFDR(parseInt(req.params.fdr_id));
    if (!result) return res.status(404).json({ message: 'FDR not found.' });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getRiskQueueHandler = async (req, res) => {
  try {
    const queue = await getRiskQueue();
    res.json(queue);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getFDRRisk, getRiskQueueHandler };
