require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const { auditMiddleware } = require('./middleware/auditLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { verifyToken } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const fdrRoutes = require('./routes/fdr');
const adminRoutes = require('./routes/admin');
const releaseRoutes = require('./routes/release');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));
app.use(express.json());
app.use(apiLimiter);
app.use(auditMiddleware);

app.use('/uploads', verifyToken, express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/fdr', fdrRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/release', releaseRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'OK' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  try {
    const { startScheduler } = require('./services/scheduler');
    startScheduler();
  } catch (err) {
    console.error('[SCHEDULER] Failed to start:', err.message);
  }
});
