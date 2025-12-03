const logger = require('../config/logger');
const responseFormatter = require('../utils/responseFormatter');
const { AppError } = require('../utils/errors');

/**
 * Global error handler middleware
 * Must be used as the last middleware in the Express app
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id,
  });

  // Prisma errors
  if (err.code === 'P2002') {
    const message = 'Duplicate field value entered';
    error = new AppError(message, 409);
  }

  if (err.code === 'P2014') {
    const message = 'Invalid ID provided';
    error = new AppError(message, 400);
  }

  if (err.code === 'P2003') {
    const message = 'Invalid input data';
    error = new AppError(message, 400);
  }

  // Validation errors (from Zod or Joi)
  if (err.name === 'ValidationError' || err.name === 'ZodError') {
    const message = err.details 
      ? err.details.map(detail => detail.message).join(', ')
      : err.errors?.map(e => e.message).join(', ') || 'Validation error';
    error = new AppError(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    error = new AppError('Token expired', 401);
  }

  // Cast errors (invalid ObjectId, etc.)
  if (err.name === 'CastError') {
    error = new AppError('Invalid ID format', 400);
  }

  // Send error response
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';
  const errors = error.errors || null;

  return responseFormatter.error(res, message, statusCode, errors);
};

/**
 * Handle 404 errors
 */
const notFoundHandler = (req, res, next) => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};

