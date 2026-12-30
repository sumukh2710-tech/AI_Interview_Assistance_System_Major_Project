const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { config, getIntegrationStatus } = require('./config/env');
const { connectDatabase, isDatabaseConnected } = require('./config/db');
const { initFirebase } = require('./config/firebase');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const aptitudeRoutes = require('./routes/aptitudeRoutes');
const codingRoutes = require('./routes/codingRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Security headers & CORS
app.use(helmet());
const allowedOrigins = config.frontendOrigin
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl requests with no Origin header
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes(clean) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(clean) ||
        /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(clean)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use('/api', apiLimiter);

// Friendly root status route
app.get('/', (_req, res) => {
  res.json({
    success: true,
    service: 'Complete Interview Assistant API',
    status: 'online',
    health: '/api/health',
  });
});

// Health & integration status endpoint (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Complete Interview Assistant API',
    timestamp: new Date().toISOString(),
    databaseConnected: isDatabaseConnected(),
    integrations: getIntegrationStatus(),
  });
});

// Mount feature routes
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/aptitude', aptitudeRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  initFirebase();
  await connectDatabase();

  app.listen(config.port, () => {
    console.log(`[Server] Complete Interview Assistant API running on http://localhost:${config.port}`);
    console.log(`[Server] Health check: http://localhost:${config.port}/api/health`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
