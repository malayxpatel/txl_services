const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const logger = require('../config/logger');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const { ConflictError, AuthenticationError, NotFoundError, ValidationError } = require('../utils/errors');

class AuthService {
  /**
   * Register a new user
   */
  async register(data) {
    try {
      const { email, password, firstName, lastName, phone, role } = data;

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email },
            ...(phone ? [{ phone }] : []),
          ],
          deletedAt: null,
        },
      });

      if (existingUser) {
        throw new ConflictError('User with this email or phone already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          phone,
          role: role || 'USER',
          status: 'PENDING_VERIFICATION',
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      logger.info(`User registered: ${user.id}`);

      return user;
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password) {
    try {
      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      if (!user || user.deletedAt) {
        throw new AuthenticationError('Invalid email or password');
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      if (!isPasswordValid) {
        throw new AuthenticationError('Invalid email or password');
      }

      // Check if account is active
      if (user.status !== 'ACTIVE') {
        throw new AuthenticationError(`Account is ${user.status.toLowerCase()}`);
      }

      // Generate tokens
      const accessToken = generateAccessToken(user.id, user.role);
      const refreshToken = generateRefreshToken(user.id);

      // Calculate refresh token expiry
      const refreshTokenExpiresAt = new Date();
      refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + 7); // 7 days

      // Update user with refresh token and last login
      await prisma.user.update({
        where: { id: user.id },
        data: {
          refreshToken,
          refreshTokenExpiresAt,
          lastLoginAt: new Date(),
        },
      });

      logger.info(`User logged in: ${user.id}`);

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken) {
    try {
      // Find user with matching refresh token
      const user = await prisma.user.findFirst({
        where: {
          refreshToken,
          refreshTokenExpiresAt: {
            gte: new Date(),
          },
          deletedAt: null,
        },
      });

      if (!user) {
        throw new AuthenticationError('Invalid or expired refresh token');
      }

      // Generate new access token
      const accessToken = generateAccessToken(user.id, user.role);

      logger.info(`Access token refreshed for user: ${user.id}`);

      return {
        accessToken,
      };
    } catch (error) {
      logger.error('Refresh token error:', error);
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(userId) {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: {
          refreshToken: null,
          refreshTokenExpiresAt: null,
        },
      });

      logger.info(`User logged out: ${userId}`);
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Change password
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Get user
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user || user.deletedAt) {
        throw new NotFoundError('User');
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);

      if (!isPasswordValid) {
        throw new AuthenticationError('Current password is incorrect');
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, 12);

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          updatedBy: userId,
        },
      });

      logger.info(`Password changed for user: ${userId}`);
    } catch (error) {
      logger.error('Change password error:', error);
      throw error;
    }
  }
}

module.exports = new AuthService();

