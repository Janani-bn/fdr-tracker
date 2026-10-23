const express = require('express');
const router = express.Router();
const { verifyToken, requireRole, ADMIN_ROLES } = require('../middleware/auth');
const { getAllFDRs, updateFDRStatus, flagFDR, unflagFDR, getDashboardStats, getReports } = require('../controllers/adminController');
const { submitVerification, getVerification } = require('../controllers/bankVerificationController');
const { getAllReleaseRequests, reviewReleaseRequest } = require('../controllers/releaseController');
const { getAuditLogs } = require('../controllers/auditController');
const { getAlertConfigs, createAlertConfig, updateAlertConfig, deleteAlertConfig } = require('../controllers/alertConfigController');
const { getObservations, addObservation, deleteObservation } = require('../controllers/scrutinyController');
const { scanMaturityDates } = require('../services/scheduler');

router.get('/fdrs', verifyToken, requireRole(...ADMIN_ROLES), getAllFDRs);
router.patch('/fdrs/:id/status', verifyToken, requireRole('aicte_admin', 'approver', 'super_admin'), updateFDRStatus);
router.patch('/fdrs/:id/flag', verifyToken, requireRole(...ADMIN_ROLES), flagFDR);
router.patch('/fdrs/:id/unflag', verifyToken, requireRole(...ADMIN_ROLES), unflagFDR);
router.get('/dashboard', verifyToken, requireRole(...ADMIN_ROLES), getDashboardStats);
router.get('/reports', verifyToken, requireRole(...ADMIN_ROLES), getReports);

router.post('/fdrs/:fdr_id/verify', verifyToken, requireRole(...ADMIN_ROLES), submitVerification);
router.get('/fdrs/:fdr_id/verification', verifyToken, requireRole(...ADMIN_ROLES), getVerification);

router.get('/release-requests', verifyToken, requireRole('aicte_admin', 'approver', 'super_admin'), getAllReleaseRequests);
router.patch('/release-requests/:id', verifyToken, requireRole('aicte_admin', 'approver', 'super_admin'), reviewReleaseRequest);

router.get('/audit-logs', verifyToken, requireRole('super_admin', 'aicte_admin'), getAuditLogs);

router.get('/alert-configs', verifyToken, requireRole('super_admin', 'aicte_admin'), getAlertConfigs);
router.post('/alert-configs', verifyToken, requireRole('super_admin'), createAlertConfig);
router.patch('/alert-configs/:id', verifyToken, requireRole('super_admin'), updateAlertConfig);
router.delete('/alert-configs/:id', verifyToken, requireRole('super_admin'), deleteAlertConfig);

router.get('/fdrs/:fdr_id/observations', verifyToken, requireRole(...ADMIN_ROLES), getObservations);
router.post('/fdrs/:fdr_id/observations', verifyToken, requireRole(...ADMIN_ROLES), addObservation);
router.delete('/observations/:id', verifyToken, requireRole(...ADMIN_ROLES), deleteObservation);

router.post('/trigger-scan', verifyToken, requireRole('super_admin'), async (req, res) => {
  try {
    await scanMaturityDates();
    await req.audit('trigger_maturity_scan', 'system', null, {});
    res.json({ message: 'Maturity scan triggered.' });
  } catch (err) {
    res.status(500).json({ message: 'Scan failed.' });
  }
});

module.exports = router;
