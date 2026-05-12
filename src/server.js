const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const store = require('./db/store');
const authRoutes = require('./routes/auth');
const activityRoutes = require('./routes/activities');
const agentsPrivateRoutes = require('./routes/agentsPrivate');
const webhookRoutes = require('./routes/webhook');
const agentsRoutes = require('./routes/agents');
const { validateCsrf } = require('./middleware/auth');

const app = express();

// ─── Security Headers ──────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: config.isProduction ? undefined : false,
  crossOriginEmbedderPolicy: false,
}));

// ─── CORS (locked to frontend domain only) ─────────────────
app.use(cors({
  origin: config.cors.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  maxAge: 86400, // 24 hours
}));

// ─── Body Parsing ──────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// ─── Global Rate Limiter ───────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.', code: 'RATE_LIMITED' },
});
app.use('/auth', globalLimiter);

// ─── CSRF Validation (on all state-changing requests) ──────
app.use('/auth', validateCsrf);

// ─── Routes ────────────────────────────────────────────────
app.use('/auth', authRoutes);
app.use('/auth', activityRoutes);
app.use('/auth', agentsPrivateRoutes);
app.use('/webhook', webhookRoutes);
app.use('/webhook', agentsRoutes);

// ─── Health Check ──────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── 404 Handler ───────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
});

// ─── Error Handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', code: 'SERVER_ERROR' });
});

// ─── Start Server ──────────────────────────────────────────
async function start() {
  await store.init();

  app.listen(config.port, () => {
    console.log(`Auth API server running on port ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`CORS origin: ${config.cors.frontendUrl}`);
    console.log(`Rate limit: ${config.rateLimit.loginMaxAttempts} attempts per ${config.rateLimit.loginWindowMs / 60000}min`);
    console.log(`Account lockout: ${config.rateLimit.accountLockoutDurationMs / 60000}min`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
