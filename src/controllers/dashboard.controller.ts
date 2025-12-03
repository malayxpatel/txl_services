const dashboardService = require('../services/dashboard.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class DashboardController {
  getRealtimeKpis = asyncHandler(async (req, res) => {
    const data = await dashboardService.getRealtimeKpis(req.query);
    return responseFormatter.success(res, data, 'Dashboard KPIs retrieved');
  });

  listSnapshots = asyncHandler(async (req, res) => {
    const result = await dashboardService.listSnapshots(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Snapshots retrieved');
  });

  createSnapshot = asyncHandler(async (req, res) => {
    const snapshot = await dashboardService.createSnapshot(req.body, req.userId);
    return responseFormatter.success(res, snapshot, 'Snapshot created', 201);
  });
}

module.exports = new DashboardController();

