const authService = require('../services/auth.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class AuthController {
  /**
   * Register new user
   */
  register = asyncHandler(async (req, res) => {
    const user = await authService.register(req.body);
    return responseFormatter.success(
      res,
      user,
      'User registered successfully. Please verify your email.',
      201
    );
  });

  /**
   * Login user
   */
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return responseFormatter.success(res, result, 'Login successful');
  });

  /**
   * Refresh access token
   */
  refreshToken = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    const result = await authService.refreshAccessToken(refreshToken);
    return responseFormatter.success(res, result, 'Token refreshed successfully');
  });

  /**
   * Logout user
   */
  logout = asyncHandler(async (req, res) => {
    await authService.logout(req.userId);
    return responseFormatter.success(res, null, 'Logged out successfully');
  });

  /**
   * Get current user profile
   */
  getProfile = asyncHandler(async (req, res) => {
    // User is already attached to req by authenticate middleware
    return responseFormatter.success(res, {
      id: req.user.id,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role,
      status: req.user.status,
    }, 'Profile retrieved successfully');
  });

  /**
   * Change password
   */
  changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.userId, currentPassword, newPassword);
    return responseFormatter.success(res, null, 'Password changed successfully');
  });
}

module.exports = new AuthController();

