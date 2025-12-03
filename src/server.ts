const express = require('express');
const compression = require('compression');
const config = require('./config/env');
const logger = require('./config/logger');
const prisma = require('./config/database');
const {
  securityHeaders,
  corsMiddleware,
  apiLimiter,
  hppMiddleware,
  requestIdMiddleware,
  requestLogger,
} = require('./middlewares/security');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { auditLog } = require('./middlewares/audit');
const { sanitizeMiddleware } = require('./utils/sanitize');

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const driverRoutes = require('./routes/driver.routes');
const tripRoutes = require('./routes/trip.routes');
const rolesRoutes = require('./routes/roles.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

// Initialize Express app
const app = express();

// Trust proxy (important for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(requestIdMiddleware);
app.use(requestLogger);
app.use(hppMiddleware);
app.use(sanitizeMiddleware);

// Health check endpoint (before rate limiting)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
const apiVersion = config.API_VERSION;
const apiBasePath = `/api/${apiVersion}`;

// Apply rate limiting to all API routes
app.use(apiBasePath, apiLimiter);

// Mount routes
app.use(`${apiBasePath}/auth`, authRoutes);
app.use(`${apiBasePath}/users`, userRoutes);
app.use(`${apiBasePath}/drivers`, driverRoutes);
app.use(`${apiBasePath}/trips`, tripRoutes);
app.use(`${apiBasePath}/roles`, rolesRoutes);
app.use(`${apiBasePath}/dashboard`, dashboardRoutes);

// Audit logging (before protected routes)
app.use(apiBasePath, auditLog);

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = config.PORT;

const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    logger.info('Database connected successfully');

    // Start server
    app.listen(PORT, () => {
      logger.info(`Server running in ${config.NODE_ENV} mode on port ${PORT}`);
      logger.info(`API base path: ${apiBasePath}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection:', err);
  // Close server & exit process
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;

