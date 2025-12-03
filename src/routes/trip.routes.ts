const express = require('express');
const tripController = require('../controllers/trip.controller');
const {
  validateCreateTrip,
  validateListTrips,
  validateTripIdParam,
  validateAssignDriver,
  validateUpdateTripStatus,
  validateCancelTrip,
  validateTripEvent,
  validateTripWaypoint,
} = require('../validators/trip.validator');
const { authenticate } = require('../middlewares/auth');
const { requirePermission, requireRole } = require('../middlewares/rbac');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SUPPORT'));

router.get('/', requirePermission('trips', 'read'), validateListTrips, tripController.listTrips);

router.get(
  '/:id',
  requirePermission('trips', 'read'),
  validateTripIdParam,
  tripController.getTripById
);

router.post(
  '/',
  requirePermission('trips', 'create'),
  validateCreateTrip,
  tripController.createTrip
);

router.patch(
  '/:id/assign-driver',
  requirePermission('trips', 'update'),
  validateAssignDriver,
  tripController.assignDriver
);

router.patch(
  '/:id/status',
  requirePermission('trips', 'update'),
  validateUpdateTripStatus,
  tripController.updateStatus
);

router.patch(
  '/:id/cancel',
  requirePermission('trips', 'update'),
  validateCancelTrip,
  tripController.cancelTrip
);

router.post(
  '/:id/events',
  requirePermission('trips', 'update'),
  validateTripEvent,
  tripController.addEvent
);

router.get(
  '/:id/events',
  requirePermission('trips', 'read'),
  validateTripIdParam,
  tripController.listEvents
);

router.post(
  '/:id/waypoints',
  requirePermission('trips', 'update'),
  validateTripWaypoint,
  tripController.addWaypoint
);

router.get(
  '/:id/waypoints',
  requirePermission('trips', 'read'),
  validateTripIdParam,
  tripController.listWaypoints
);

module.exports = router;

