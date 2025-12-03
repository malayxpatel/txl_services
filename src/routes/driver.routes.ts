const express = require('express');
const driverController = require('../controllers/driver.controller');
const {
  validateCreateDriver,
  validateUpdateDriver,
  validateUpdateDriverStatus,
  validateDriverLocation,
  validateDriverIdParam,
  validateListDrivers,
  validateCreateDriverDocument,
  validateUpdateDriverDocument,
  validateCreatePayout,
  validateShiftIdParam,
  validateListPayouts,
} = require('../validators/driver.validator');
const { authenticate } = require('../middlewares/auth');
const { requirePermission, requireRole } = require('../middlewares/rbac');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('SUPER_ADMIN', 'ADMIN', 'MANAGER'));

router.get(
  '/',
  requirePermission('drivers', 'read'),
  validateListDrivers,
  driverController.listDrivers
);

router.get(
  '/:id',
  requirePermission('drivers', 'read'),
  validateDriverIdParam,
  driverController.getDriverById
);

router.post(
  '/',
  requirePermission('drivers', 'create'),
  validateCreateDriver,
  driverController.createDriver
);

router.put(
  '/:id',
  requirePermission('drivers', 'update'),
  validateUpdateDriver,
  driverController.updateDriver
);

router.patch(
  '/:id/status',
  requirePermission('drivers', 'update'),
  validateUpdateDriverStatus,
  driverController.updateStatus
);

router.patch(
  '/:id/location',
  requirePermission('drivers', 'update'),
  validateDriverLocation,
  driverController.updateLocation
);

router.post(
  '/:id/documents',
  requirePermission('drivers', 'update'),
  validateCreateDriverDocument,
  driverController.addDocument
);

router.patch(
  '/:id/documents/:documentId',
  requirePermission('drivers', 'update'),
  validateUpdateDriverDocument,
  driverController.updateDocument
);

router.delete(
  '/:id/documents/:documentId',
  requirePermission('drivers', 'update'),
  validateUpdateDriverDocument,
  driverController.deleteDocument
);

router.get(
  '/:id/payouts',
  requirePermission('drivers', 'read'),
  validateListPayouts,
  driverController.listPayouts
);

router.post(
  '/:id/payouts',
  requirePermission('drivers', 'update'),
  validateCreatePayout,
  driverController.createPayout
);

router.get(
  '/:id/shifts',
  requirePermission('drivers', 'read'),
  validateDriverIdParam,
  driverController.listShifts
);

router.post(
  '/:id/shifts/start',
  requirePermission('drivers', 'update'),
  validateDriverIdParam,
  driverController.startShift
);

router.post(
  '/:id/shifts/:shiftId/end',
  requirePermission('drivers', 'update'),
  validateShiftIdParam,
  driverController.endShift
);

router.get(
  '/:id/trips',
  requirePermission('trips', 'read'),
  validateDriverIdParam,
  driverController.getDriverTrips
);

module.exports = router;

