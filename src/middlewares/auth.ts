const jwt = require('jsonwebtoken');
const config = require('../config/env');
const prisma = require('../config/database');
const logger = require('../config/logger');
const { AuthenticationError } = require('../utils/errors');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('No token provided');
    }

    const token = authHeader.substring(7);

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new AuthenticationError('Token expired');
      }
      throw new AuthenticationError('Invalid token');
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { 
        id: decoded.userId,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        permissions: {
          include: {
            permission: true,
          },
        },
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new AuthenticationError('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new AuthenticationError('Account is not active');
    }

    const directPermissions = user.permissions?.map((assignment) => assignment.permission) ?? [];
    const rolePermissions =
      user.roles
        ?.flatMap((userRole) => userRole.role.permissions?.map((rp) => rp.permission) ?? [])
        ?? [];

    const permissionMap = new Map();
    directPermissions.concat(rolePermissions).forEach((permission) => {
      const key = `${permission.resource}:${permission.action}`;
      if (!permissionMap.has(key)) {
        permissionMap.set(key, permission);
      }
    });

    const aggregatedPermissions = Array.from(permissionMap.values());

    // Attach user to request
    req.user = {
      ...user,
      allPermissions: aggregatedPermissions,
    };
    req.userId = user.id;
    
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Verify refresh token
 */
const authenticateRefresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AuthenticationError('Refresh token required');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET);
    } catch (error) {
      throw new AuthenticationError('Invalid refresh token');
    }

    // Verify token exists in database
    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId,
        refreshToken: refreshToken,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        refreshTokenExpiresAt: true,
      },
    });

    if (!user) {
      throw new AuthenticationError('Invalid refresh token');
    }

    // Check if refresh token is expired
    if (new Date() > new Date(user.refreshTokenExpiresAt)) {
      throw new AuthenticationError('Refresh token expired');
    }

    req.user = user;
    req.userId = user.id;
    
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication - doesn't fail if token is missing
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      try {
        const decoded = jwt.verify(token, config.JWT_SECRET);
        const user = await prisma.user.findUnique({
          where: { 
            id: decoded.userId,
            deletedAt: null,
          },
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
          },
        });
        
        if (user && user.status === 'ACTIVE') {
          req.user = user;
          req.userId = user.id;
        }
      } catch (error) {
        // Ignore authentication errors for optional auth
        logger.debug('Optional auth failed:', error.message);
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authenticate,
  authenticateRefresh,
  optionalAuthenticate,
};

