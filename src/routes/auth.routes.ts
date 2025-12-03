const express = require('express');
const authController = require('../controllers/auth.controller');
const {
  validateRegister,
  validateLogin,
  validateRefreshToken,
  validateChangePassword,
} = require('../validators/auth.validator');
const { authenticate, authenticateRefresh } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/security');

const router = express.Router();

// Public routes
router.post('/register', authLimiter, validateRegister, authController.register);
router.post('/login', authLimiter, validateLogin, authController.login);
router.post('/refresh-token', validateRefreshToken, authenticateRefresh, authController.refreshToken);

// Protected routes
router.get('/profile', authenticate, authController.getProfile);
router.post('/logout', authenticate, authController.logout);
router.post('/change-password', authenticate, validateChangePassword, authController.changePassword);

module.exports = router;

