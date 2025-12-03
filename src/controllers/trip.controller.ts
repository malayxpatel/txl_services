const tripService = require('../services/trip.service');
const responseFormatter = require('../utils/responseFormatter');
const { asyncHandler } = require('../middlewares/errorHandler');

class TripController {
  listTrips = asyncHandler(async (req, res) => {
    const result = await tripService.listTrips(req.query);
    return responseFormatter.paginated(res, result.data, result.pagination, 'Trips retrieved');
  });

  getTripById = asyncHandler(async (req, res) => {
    const trip = await tripService.getTripById(req.params.id);
    return responseFormatter.success(res, trip, 'Trip retrieved');
  });

  createTrip = asyncHandler(async (req, res) => {
    const trip = await tripService.createTrip(req.body, req.userId);
    return responseFormatter.success(res, trip, 'Trip created', 201);
  });

  assignDriver = asyncHandler(async (req, res) => {
    const trip = await tripService.assignDriver(req.params.id, req.body.driverId, req.userId);
    return responseFormatter.success(res, trip, 'Driver assigned');
  });

  updateStatus = asyncHandler(async (req, res) => {
    const trip = await tripService.updateStatus(
      req.params.id,
      req.body.status,
      req.userId,
      req.body.note
    );
    return responseFormatter.success(res, trip, 'Trip status updated');
  });

  cancelTrip = asyncHandler(async (req, res) => {
    const trip = await tripService.cancelTrip(
      req.params.id,
      req.body.reason,
      req.body.source,
      req.userId
    );
    return responseFormatter.success(res, trip, 'Trip cancelled');
  });

  addEvent = asyncHandler(async (req, res) => {
    const event = await tripService.addEvent(req.params.id, req.body, req.userId);
    return responseFormatter.success(res, event, 'Trip event recorded', 201);
  });

  listEvents = asyncHandler(async (req, res) => {
    const events = await tripService.listEvents(req.params.id);
    return responseFormatter.success(res, events, 'Trip events retrieved');
  });

  addWaypoint = asyncHandler(async (req, res) => {
    const waypoint = await tripService.addWaypoint(req.params.id, req.body);
    return responseFormatter.success(res, waypoint, 'Waypoint recorded', 201);
  });

  listWaypoints = asyncHandler(async (req, res) => {
    const waypoints = await tripService.listWaypoints(req.params.id);
    return responseFormatter.success(res, waypoints, 'Trip waypoints retrieved');
  });
}

module.exports = new TripController();

