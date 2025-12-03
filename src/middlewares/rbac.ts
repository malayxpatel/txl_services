const { AuthorizationError } = require('../utils/errors');
const logger = require('../config/logger');

/**
 * Role-based access control middleware
 * @param {Array} allowedRoles - Array of allowed roles
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthorizationError('Authentication required');
      }

      if (!allowedRoles.includes(req.user.role)) {
        logger.warn(`Access denied: User ${req.user.id} with role ${req.user.role} attempted to access resource requiring roles: ${allowedRoles.join(', ')}`);
        throw new AuthorizationError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

const getUserPermissions = (req) => {
  if (!req.user) return [];
  if (req.user.allPermissions) {
    return req.user.allPermissions;
  }

  return req.user.permissions?.map((assignment) => assignment.permission) ?? [];
};

/**
 * Permission-based access control middleware
 * @param {string} resource - Resource name
 * @param {string} action - Action name (create, read, update, delete, etc.)
 */
const requirePermission = (resource, action) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthorizationError('Authentication required');
      }

      // Super admins have all permissions
      if (req.user.role === 'SUPER_ADMIN') {
        return next();
      }

      // Check if user has the required permission
      const permissions = getUserPermissions(req);
      const hasPermission = permissions.some(
        (permission) =>
          permission.resource === resource && permission.action === action
      );

      if (!hasPermission) {
        logger.warn(`Permission denied: User ${req.user.id} attempted ${action} on ${resource}`);
        throw new AuthorizationError(`Permission denied: ${action} on ${resource}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if user owns the resource or has admin role
 * @param {Function} getResourceOwnerId - Function to get resource owner ID from request
 */
const requireOwnershipOrRole = (getResourceOwnerId, ...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthorizationError('Authentication required');
      }

      // Allow if user has required role
      if (allowedRoles.includes(req.user.role)) {
        return next();
      }

      // Check ownership
      const resourceOwnerId = await getResourceOwnerId(req);
      
      if (resourceOwnerId !== req.user.id) {
        throw new AuthorizationError('You can only access your own resources');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to check multiple permissions (OR logic)
 * User needs at least one of the specified permissions
 */
const requireAnyPermission = (...permissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthorizationError('Authentication required');
      }

      // Super admins have all permissions
      if (req.user.role === 'SUPER_ADMIN') {
        return next();
      }

      // Check if user has at least one permission
      const userPermissions = getUserPermissions(req);
      const hasAnyPermission = permissions.some(([resource, action]) =>
        userPermissions.some(
          (permission) => permission.resource === resource && permission.action === action
        )
      );

      if (!hasAnyPermission) {
        throw new AuthorizationError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to check multiple permissions (AND logic)
 * User needs all specified permissions
 */
const requireAllPermissions = (...permissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AuthorizationError('Authentication required');
      }

      // Super admins have all permissions
      if (req.user.role === 'SUPER_ADMIN') {
        return next();
      }

      // Check if user has all permissions
      const userPermissions = getUserPermissions(req);
      const hasAllPermissions = permissions.every(([resource, action]) =>
        userPermissions.some(
          (permission) => permission.resource === resource && permission.action === action
        )
      );

      if (!hasAllPermissions) {
        throw new AuthorizationError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  requireRole,
  requirePermission,
  requireOwnershipOrRole,
  requireAnyPermission,
  requireAllPermissions,
};

