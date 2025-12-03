const permissionService = require('../services/permission.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class PermissionController {
  listPermissions = asyncHandler(async (req, res) => {
    const result = await permissionService.listPermissions(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Permissions retrieved');
  });

  getPermissionById = asyncHandler(async (req, res) => {
    const permission = await permissionService.getPermissionById(req.params.id);
    return responseFormatter.success(res, permission, 'Permission retrieved');
  });

  createPermission = asyncHandler(async (req, res) => {
    const permission = await permissionService.createPermission(req.body, req.userId);
    return responseFormatter.success(res, permission, 'Permission created', 201);
  });

  updatePermission = asyncHandler(async (req, res) => {
    const permission = await permissionService.updatePermission(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, permission, 'Permission updated');
  });

  deletePermission = asyncHandler(async (req, res) => {
    await permissionService.deletePermission(req.params.id);
    return responseFormatter.success(res, null, 'Permission deleted');
  });
}

module.exports = new PermissionController();

