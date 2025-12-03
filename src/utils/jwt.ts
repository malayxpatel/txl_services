const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Generate JWT access token
 * @param {string} userId - User ID
 * @param {string} role - User role
 * @returns {string} JWT token
 */
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { 
      userId, 
      role,
      type: 'access',
    },
    config.JWT_SECRET,
    { 
      expiresIn: config.JWT_EXPIRES_IN,
    }
  );
};

/**
 * Generate JWT refresh token
 * @param {string} userId - User ID
 * @returns {string} JWT refresh token
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { 
      userId,
      type: 'refresh',
    },
    config.JWT_REFRESH_SECRET,
    { 
      expiresIn: config.JWT_REFRESH_EXPIRES_IN,
    }
  );
};

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @param {boolean} isRefresh - Whether this is a refresh token
 * @returns {Object} Decoded token payload
 */
const verifyToken = (token, isRefresh = false) => {
  const secret = isRefresh ? config.JWT_REFRESH_SECRET : config.JWT_SECRET;
  return jwt.verify(token, secret);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
};

