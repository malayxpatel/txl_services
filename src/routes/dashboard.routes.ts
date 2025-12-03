const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const {
  validateKpiQuery,
  validateSnapshotCreate,
  validateSnapshotList,
} = require('../validators/dashboard.validator');
const { authenticate } = require('../middlewares/auth');
const { requireRole, requirePermission } = require('../middlewares/rbac');

const router = express.Router();

router.use(authenticate);
router.use(requireRole('SUPER_ADMIN', 'ADMIN', 'MANAGER'));

router.get(
  '/kpis',
  requirePermission('dashboard', 'read'),
  validateKpiQuery,
  dashboardController.getRealtimeKpis
);

router.get(
  '/kpis/snapshots',
  requirePermission('dashboard', 'read'),
  validateSnapshotList,
  dashboardController.listSnapshots
);

router.post(
  '/kpis/snapshots',
  requirePermission('dashboard', 'create'),
  validateSnapshotCreate,
  dashboardController.createSnapshot
);

module.exports = router;

