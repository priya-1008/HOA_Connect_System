require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { securityHeaders, createRateLimiter } = require('./middleware/securityMiddleware');
const { startBillingCron } = require('./utils/billingAutomation');

const authRoutes = require('./routes/authRoute');
const dashboardRoutes = require('./routes/dashboardRoute');
const reportRoutes = require('./routes/reportRoute');
const announcementRoutes = require('./routes/announcementRoute');
const superAdminRoutes = require('./routes/superAdminRoute');
const amenityRoutes = require('./routes/amenityRoute');
const hoaAdminRoutes = require('./routes/hoaAdminRoute');
const residentRoutes = require('./routes/residentRoute');

const app = express();
connectDB();

if (process.env.ENABLE_BILLING_CRON === 'true') {
  startBillingCron();
} else {
  console.log('[BillingCron] Disabled (set ENABLE_BILLING_CRON=true to enable daily scheduler).');
}

// Trust proxy headers when hosted behind Render/Railway/Nginx
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));

const configuredOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]
  .map((o) => (o ? o.trim().replace(/\/$/, '') : ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (Postman, curl, server-to-server) with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (configuredOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use("/uploads/receipts", express.static("uploads/receipts"));
app.use("/uploads/complaints", express.static("uploads/complaints"));
app.use("/uploads/expenses", express.static("uploads/expenses"));

// Routes
app.use('/auth', authRateLimiter, authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/reports', reportRoutes);
app.use('/announcements', announcementRoutes);
app.use('/superadmin', superAdminRoutes);
app.use('/amenities', amenityRoutes);
app.use('/hoaadmin', hoaAdminRoutes);
app.use('/resident', residentRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  const statusCode = err.message && err.message.startsWith('CORS blocked') ? 403 : 500;
  res.status(statusCode).json({ message: statusCode === 403 ? err.message : 'Server error', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));