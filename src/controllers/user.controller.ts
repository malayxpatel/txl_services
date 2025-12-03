const userService = require('../services/user.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class UserController {
  listUsers = asyncHandler(async (req, res) => {
    const result = await userService.listUsers(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Users retrieved');
  });

  getUserById = asyncHandler(async (req, res) => {
    const user = await userService.getById(req.params.id, { includeDeleted: true });
    return responseFormatter.success(res, user, 'User retrieved');
  });

  createUser = asyncHandler(async (req, res) => {
    const user = await userService.createUser(req.body, req.userId);
    return responseFormatter.success(res, user, 'User created successfully', 201);
  });

  updateUser = asyncHandler(async (req, res) => {
    const user = await userService.updateUser(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, user, 'User updated successfully');
  });

  updateUserStatus = asyncHandler(async (req, res) => {
    const user = await userService.updateStatus(
      req.params.id,
      req.body.status,
      req.userId,
      req.body.reason
    );
    return responseFormatter.success(res, user, 'User status updated');
  });

  deleteUser = asyncHandler(async (req, res) => {
    await userService.softDelete(req.params.id, req.userId);
    return responseFormatter.success(res, null, 'User soft deleted');
  });

  restoreUser = asyncHandler(async (req, res) => {
    const user = await userService.restore(req.params.id, req.userId);
    return responseFormatter.success(res, user, 'User restored successfully');
  });

  getUserTrips = asyncHandler(async (req, res) => {
    const result = await userService.getUserTrips(req.params.id, req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'User trips retrieved');
  });
}

module.exports = new UserController();

