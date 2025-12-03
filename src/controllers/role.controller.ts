const roleService = require('../services/role.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class RoleController {
  listRoles = asyncHandler(async (req, res) => {
    const result = await roleService.listRoles(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Roles retrieved');
  });

  getRoleById = asyncHandler(async (req, res) => {
    const role = await roleService.getRoleById(req.params.id);
    return responseFormatter.success(res, role, 'Role retrieved');
  });

  createRole = asyncHandler(async (req, res) => {
    const role = await roleService.createRole(req.body, req.userId);
    return responseFormatter.success(res, role, 'Role created', 201);
  });

  updateRole = asyncHandler(async (req, res) => {
    const role = await roleService.updateRole(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, role, 'Role updated');
  });

  deleteRole = asyncHandler(async (req, res) => {
    await roleService.deleteRole(req.params.id, req.userId);
    return responseFormatter.success(res, null, 'Role deleted');
  });

  assignRole = asyncHandler(async (req, res) => {
    const role = await roleService.assignRoleToUser(req.params.id, req.body.userId, req.userId);
    return responseFormatter.success(res, role, 'Role assigned to user');
  });

  removeRole = asyncHandler(async (req, res) => {
    await roleService.removeRoleFromUser(req.params.id, req.params.userId);
    return responseFormatter.success(res, null, 'Role removed from user');
  });

  listUserRoles = asyncHandler(async (req, res) => {
    const roles = await roleService.listUserRoles(req.params.userId);
    return responseFormatter.success(res, roles, 'User roles retrieved');
  });
}

module.exports = new RoleController();

