const express = require('express');
const userController = require('../controllers/user.controller');
const {
  validateCreateUser,
  validateUpdateUser,
  validateUpdateUserStatus,
  validateGetUserById,
  validateListUsers,
} = require('../validators/user.validator');
const { authenticate } = require('../middlewares/auth');
const { requirePermission, requireRole } = require('../middlewares/rbac');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('SUPER_ADMIN', 'ADMIN', 'MANAGER'));

router.get(
  '/',
  requirePermission('users', 'read'),
  validateListUsers,
  userController.listUsers
);

router.get(
  '/:id',
  requirePermission('users', 'read'),
  validateGetUserById,
  userController.getUserById
);

router.post(
  '/',
  requirePermission('users', 'create'),
  validateCreateUser,
  userController.createUser
);

router.put(
  '/:id',
  requirePermission('users', 'update'),
  validateUpdateUser,
  userController.updateUser
);

router.patch(
  '/:id/status',
  requirePermission('users', 'update'),
  validateUpdateUserStatus,
  userController.updateUserStatus
);

router.delete(
  '/:id',
  requirePermission('users', 'delete'),
  validateGetUserById,
  userController.deleteUser
);

router.post(
  '/:id/restore',
  requirePermission('users', 'update'),
  validateGetUserById,
  userController.restoreUser
);

router.get(
  '/:id/trips',
  requirePermission('trips', 'read'),
  validateGetUserById,
  userController.getUserTrips
);

module.exports = router;

