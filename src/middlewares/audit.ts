const prisma = require('../config/database');
const logger = require('../config/logger');

/**
 * Audit log middleware
 * Logs all CRUD operations for audit purposes
 */
const auditLog = async (req, res, next) => {
  // Store original json method
  const originalJson = res.json.bind(res);

  // Override json method to capture response
  res.json = function (data) {
    res.responseData = data;
    return originalJson(data);
  };

  // Capture request details
  const requestDetails = {
    method: req.method,
    url: req.originalUrl,
    body: sanitizeBody(req.body),
    query: req.query,
    params: req.params,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: req.user?.id,
  };

  // Log after response is sent
  res.on('finish', async () => {
    try {
      // Only log non-GET requests or GET requests that modify data
      const shouldLog = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ||
        (req.method === 'GET' && res.statusCode >= 400);

      if (shouldLog && req.user) {
        // Extract resource and action from route
        const resource = extractResource(req.path);
        const action = extractAction(req.method, res.statusCode);

        // Extract resource ID from params or body
        const resourceId = req.params.id || req.body.id || null;

        // Determine changes (before/after for updates)
        const changes = res.responseData?.data ? JSON.stringify(res.responseData.data) : null;

        // Create audit log asynchronously (don't block response)
        setImmediate(async () => {
          try {
            await prisma.auditLog.create({
              data: {
                userId: req.user.id,
                action: action,
                resource: resource,
                resourceId: resourceId,
                changes: changes,
                ipAddress: req.ip,
                userAgent: req.get('user-agent'),
              },
            });
          } catch (error) {
            // Log error but don't fail the request
            logger.error('Failed to create audit log:', error);
          }
        });
      }
    } catch (error) {
      logger.error('Audit log error:', error);
    }
  });

  next();
};

/**
 * Extract resource name from path
 */
const extractResource = (path) => {
  // Remove /api/v1 prefix if present
  const cleanPath = path.replace(/^\/api\/v\d+\//, '');
  // Get first segment as resource
  const segments = cleanPath.split('/');
  return segments[0] || 'unknown';
};

/**
 * Extract action from HTTP method and status code
 */
const extractAction = (method, statusCode) => {
  const actionMap = {
    GET: 'read',
    POST: statusCode === 201 ? 'create' : 'create_failed',
    PUT: 'update',
    PATCH: 'update',
    DELETE: 'delete',
  };

  const baseAction = actionMap[method] || method.toLowerCase();
  
  if (statusCode >= 400) {
    return `${baseAction}_failed`;
  }

  return baseAction;
};

/**
 * Sanitize request body to remove sensitive information
 */
const sanitizeBody = (body) => {
  if (!body || typeof body !== 'object') return body;

  const sensitiveFields = ['password', 'passwordHash', 'token', 'refreshToken', 'secret'];
  const sanitized = { ...body };

  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  return sanitized;
};

module.exports = {
  auditLog,
};

