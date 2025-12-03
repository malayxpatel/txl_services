const express = require('express');
const roleController = require('../controllers/role.controller');
const permissionController = require('../controllers/permission.controller');
const {
  validateCreateRole,
  validateUpdateRole,
  validateRoleIdParam,
  validateAssignRole,
  validateAssignPermissions,
  validateCreatePermission,
  validateUpdatePermission,
  validatePermissionIdParam,
  validateListRoles,
  validateRoleUserParam,
  validateUserIdParam,
} = require('../validators/role.validator');
const { authenticate } = require('../middlewares/auth');
const { requireRole, requirePermission } = require('../middlewares/rbac');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('SUPER_ADMIN'));

// Role management
router.get(
  '/',
  requirePermission('roles', 'read'),
  validateListRoles,
  roleController.listRoles
);

router.post(
  '/',
  requirePermission('roles', 'create'),
  validateCreateRole,
  roleController.createRole
);

router.get(
  '/:id',
  requirePermission('roles', 'read'),
  validateRoleIdParam,
  roleController.getRoleById
);

router.put(
  '/:id',
  requirePermission('roles', 'update'),
  validateUpdateRole,
  roleController.updateRole
);

router.delete(
  '/:id',
  requirePermission('roles', 'delete'),
  validateRoleIdParam,
  roleController.deleteRole
);

router.post(
  '/:id/assign',
  requirePermission('roles', 'update'),
  validateAssignRole,
  roleController.assignRole
);

router.delete(
  '/:id/assign/:userId',
  requirePermission('roles', 'update'),
  validateRoleUserParam,
  roleController.removeRole
);

router.get(
  '/users/:userId',
  requirePermission('roles', 'read'),
  validateUserIdParam,
  roleController.listUserRoles
);

router.post(
  '/:id/permissions',
  requirePermission('roles', 'update'),
  validateAssignPermissions,
  roleController.updateRole
);

// Permission catalog
router.get(
  '/permissions',
  requirePermission('permissions', 'read'),
  permissionController.listPermissions
);

router.post(
  '/permissions',
  requirePermission('permissions', 'create'),
  validateCreatePermission,
  permissionController.createPermission
);

router.get(
  '/permissions/:id',
  requirePermission('permissions', 'read'),
  validatePermissionIdParam,
  permissionController.getPermissionById
);

router.put(
  '/permissions/:id',
  requirePermission('permissions', 'update'),
  validateUpdatePermission,
  permissionController.updatePermission
);

router.delete(
  '/permissions/:id',
  requirePermission('permissions', 'delete'),
  validatePermissionIdParam,
  permissionController.deletePermission
);

module.exports = router;

