const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { verifyToken, requireRole } = require('../middleware/auth');
const { submitReleaseRequest, getMyReleaseRequests, getReleaseRequestsByFDR } = require('../controllers/releaseController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'release-' + unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /pdf|jpg|jpeg|png/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    ext ? cb(null, true) : cb(new Error('Only PDF, JPG, PNG allowed.'));
  },
});

router.post('/submit', verifyToken, requireRole('institution'), upload.single('document'), submitReleaseRequest);
router.get('/my', verifyToken, requireRole('institution'), getMyReleaseRequests);
router.get('/fdr/:fdr_id', verifyToken, getReleaseRequestsByFDR);

module.exports = router;
