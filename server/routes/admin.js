const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getAllFDRs, updateFDRStatus, flagFDR, unflagFDR, getDashboardStats, getReports } = require('../controllers/adminController');

router.get('/fdrs', verifyToken, requireRole('aicte_admin'), getAllFDRs);
router.patch('/fdrs/:id/status', verifyToken, requireRole('aicte_admin'), updateFDRStatus);
router.patch('/fdrs/:id/flag', verifyToken, requireRole('aicte_admin'), flagFDR);
router.patch('/fdrs/:id/unflag', verifyToken, requireRole('aicte_admin'), unflagFDR);
router.get('/dashboard', verifyToken, requireRole('aicte_admin'), getDashboardStats);
router.get('/reports', verifyToken, requireRole('aicte_admin'), getReports);

module.exports = router;
