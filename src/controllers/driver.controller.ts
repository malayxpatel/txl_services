const driverService = require('../services/driver.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class DriverController {
  listDrivers = asyncHandler(async (req, res) => {
    const result = await driverService.listDrivers(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Drivers retrieved');
  });

  getDriverById = asyncHandler(async (req, res) => {
    const driver = await driverService.getDriverById(req.params.id);
    return responseFormatter.success(res, driver, 'Driver retrieved');
  });

  createDriver = asyncHandler(async (req, res) => {
    const driver = await driverService.createDriver(req.body, req.userId);
    return responseFormatter.success(res, driver, 'Driver created successfully', 201);
  });

  updateDriver = asyncHandler(async (req, res) => {
    await driverService.updateDriver(req.params.id, req.body, req.userId);
    const driver = await driverService.getDriverById(req.params.id);
    return responseFormatter.success(res, driver, 'Driver updated successfully');
  });

  updateStatus = asyncHandler(async (req, res) => {
    const driver = await driverService.updateStatus(
      req.params.id,
      req.body.status,
      req.userId,
      req.body.reason
    );
    return responseFormatter.success(res, driver, 'Driver status updated');
  });

  updateLocation = asyncHandler(async (req, res) => {
    const driver = await driverService.updateLocation(
      req.params.id,
      req.body.latitude,
      req.body.longitude
    );
    return responseFormatter.success(res, driver, 'Driver location updated');
  });

  addDocument = asyncHandler(async (req, res) => {
    const document = await driverService.addDocument(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, document, 'Document added', 201);
  });

  updateDocument = asyncHandler(async (req, res) => {
    const document = await driverService.updateDocument(
      req.params.id,
      req.params.documentId,
      req.body,
      req.userId
    );
    return responseFormatter.success(res, document, 'Document updated');
  });

  deleteDocument = asyncHandler(async (req, res) => {
    await driverService.deleteDocument(req.params.id, req.params.documentId);
    return responseFormatter.success(res, null, 'Document deleted');
  });

  listPayouts = asyncHandler(async (req, res) => {
    const result = await driverService.listPayouts(req.params.id, req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Driver payouts retrieved');
  });

  createPayout = asyncHandler(async (req, res) => {
    const payout = await driverService.createPayout(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, payout, 'Payout scheduled', 201);
  });

  startShift = asyncHandler(async (req, res) => {
    const shift = await driverService.startShift(req.params.id, req.userId);
    return responseFormatter.success(res, shift, 'Shift started', 201);
  });

  endShift = asyncHandler(async (req, res) => {
    const shift = await driverService.endShift(req.params.id, req.params.shiftId, req.userId);
    return responseFormatter.success(res, shift, 'Shift closed');
  });

  listShifts = asyncHandler(async (req, res) => {
    const result = await driverService.listShifts(req.params.id, req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Driver shifts retrieved');
  });

  getDriverTrips = asyncHandler(async (req, res) => {
    const result = await driverService.getDriverTrips(req.params.id, req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Driver trips retrieved');
  });
}

module.exports = new DriverController();

