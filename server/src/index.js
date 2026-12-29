const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { env } = require('./config/env');
const { connectDB } = require('./config/db');

// Route imports
const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const trendRoutes = require('./routes/trends');

const app = express();

// Middlewares
const { production } = require('./middleware/auth');
const origins = env.CLIENT_URL.split(',').map((url) => new URL(url.trim()).origin);
if (
  process.env.VERCEL === '1' &&
  process.env.VERCEL_URL &&
  /^[a-z0-9-]+\.vercel\.app$/i.test(process.env.VERCEL_URL)
) {
  origins.push('https://' + process.env.VERCEL_URL);
}
if (production && origins.some((origin) => !origin.startsWith('https://'))) {
  throw new Error('Production CLIENT_URL must use HTTPS');
}
app.disable('x-powered-by');
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '128kb' }),
  require('./routes/payments').webhook,
);
app.set('query parser', 'simple');
app.use((req, res, next) => {
  const start = performance.now();
  const id = require('node:crypto').randomUUID();
  res.set({
    'X-Request-ID': id,
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  });
  res.on('finish', () => {
    const ms = Math.round(performance.now() - start);
    if ((ms >= 750 || res.statusCode >= 500) && env.NODE_ENV !== 'test')
      console.warn(
        JSON.stringify({
          type: 'api_response',
          id,
          method: req.method,
          route: req.route?.path,
          status: res.statusCode,
          ms,
        }),
      );
  });
  next();
});
app.use(cors({ origin: origins, credentials: true }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', 'no-store');
  // Custom headers require a successful CORS preflight for cross-origin writes.
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.get('X-Kisan-Request') !== '1' ||
      (req.get('Origin') && !origins.includes(req.get('Origin'))))
  ) {
    return res.status(403).json({ success: false, message: 'Untrusted request.' });
  }
  next();
});
app.use(express.json({ limit: '64kb' }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.get('/uploads/:id([a-f0-9]{24})', require('./middleware/upload').serve);
// Retain read access to legacy local photos only.
app.get('/uploads/:file([a-zA-Z0-9_-]+\\.(jpg|jpeg|png|webp))', (req, res) =>
  res.sendFile(req.params.file, { root: path.resolve(__dirname, '../uploads') }),
);

// Health check
app.get('/api/ready', async (req, res) => {
  try {
    await require('mongoose').connection.db.admin().ping({ maxTimeMS: 2000 });
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});
app.get('/api/openapi.json', (_, res) => res.json(require('./openapi')));
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'KisanSetu Backend API',
  });
});

// API Routes
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/shopping', require('./routes/shopping'));
app.use('/api/orders', orderRoutes);
app.use('/api/payments', require('./routes/payments').router);
app.use('/api/desk', require('./routes/desk'));
app.use('/api/admin', adminRoutes);
app.use('/api/price-trends', trendRoutes);
app.use('/api/crops-districts', trendRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Request failed', res.get('X-Request-ID'), err.name, err.code);

  // Multer error handling
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File too large. Produce images cannot exceed 5MB.',
    });
  }

  if (err.name === 'MulterError')
    return res.status(400).json({ success: false, message: 'Invalid upload.' });

  // Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      message: `An account with that ${field} already exists.`,
    });
  }

  const statusCode = err.status || err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal Server Error' : 'Invalid request',
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Start Server function for modular testing
async function startServer() {
  await connectDB(env.MONGO_URI);
  const server = app.listen(env.PORT, () => {
    console.log(`\n🌾 KisanSetu Server running on http://localhost:${env.PORT}`);
    console.log(`📡 Environment: ${env.NODE_ENV}\n`);
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
