const prisma = require('../config/database');
const logger = require('../config/logger');
const {
  parsePaginationParams,
  parseSortParams,
  buildWhereClause,
  getPaginationMetadata,
} = require('../utils/pagination');
const {
  NotFoundError,
  ConflictError,
  AppError,
} = require('../utils/errors');

class TripService {
  async listTrips(query = {}) {
    const { page, limit, skip } = parsePaginationParams(query);
    const sort = parseSortParams(query, ['createdAt', 'status', 'fare'], 'createdAt', 'desc');

    const where = buildWhereClause(query, {
      searchableFields: ['pickupAddress', 'dropoffAddress'],
    });

    if (query.status) {
      where.status = query.status;
    }
    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.driverId) {
      where.driverId = query.driverId;
    }
    if (query.tripType) {
      where.tripType = query.tripType;
    }

    const [total, trips] = await prisma.$transaction([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort,
        include: this.defaultIncludes(),
      }),
    ]);

    return {
      data: trips,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getTripById(id) {
    const trip = await prisma.trip.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...this.defaultIncludes(),
        events: {
          orderBy: { recordedAt: 'asc' },
        },
        waypoints: {
          orderBy: { sequence: 'asc' },
        },
      },
    });

    if (!trip) {
      throw new NotFoundError('Trip');
    }

    return trip;
  }

  async createTrip(payload, actorId) {
    const user = await prisma.user.findFirst({
      where: { id: payload.userId, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    if (payload.driverId) {
      await this.ensureDriver(payload.driverId);
    }

    const trip = await prisma.trip.create({
      data: {
        userId: payload.userId,
        driverId: payload.driverId,
        pickupAddress: payload.pickup.address,
        pickupLat: payload.pickup.latitude,
        pickupLng: payload.pickup.longitude,
        dropoffAddress: payload.dropoff.address,
        dropoffLat: payload.dropoff.latitude,
        dropoffLng: payload.dropoff.longitude,
        distance: payload.distance,
        duration: payload.duration,
        fare: payload.fare,
        tripType: payload.tripType || 'STANDARD',
        surgeMultiplier: payload.surgeMultiplier || 1,
        status: payload.driverId ? 'ACCEPTED' : 'PENDING',
        notes: payload.notes,
        createdBy: actorId,
      },
      include: this.defaultIncludes(),
    });

    logger.info(`Trip created by ${actorId}: ${trip.id}`);

    return trip;
  }

  async assignDriver(id, driverId, actorId) {
    await this.ensureTrip(id);
    await this.ensureDriver(driverId);

    const trip = await prisma.trip.update({
      where: { id },
      data: {
        driverId,
        status: 'ACCEPTED',
        updatedBy: actorId,
      },
      include: this.defaultIncludes(),
    });

    logger.info(`Trip ${id} assigned to driver ${driverId} by ${actorId}`);
    return trip;
  }

  async updateStatus(id, status, actorId, note) {
    const trip = await this.ensureTrip(id);

    if (trip.status === 'CANCELLED') {
      throw new ConflictError('Cannot update status of cancelled trip');
    }

    const updated = await prisma.trip.update({
      where: { id },
      data: {
        status,
        updatedBy: actorId,
        startedAt: status === 'IN_PROGRESS' ? new Date() : trip.startedAt,
        completedAt: status === 'COMPLETED' ? new Date() : trip.completedAt,
      },
      include: this.defaultIncludes(),
    });

    if (note) {
      await prisma.tripEvent.create({
        data: {
          tripId: id,
          eventType: 'STATUS_CHANGE',
          description: note,
        },
      });
    }

    return updated;
  }

  async cancelTrip(id, reason, source, actorId) {
    const trip = await this.ensureTrip(id);

    if (trip.status === 'COMPLETED') {
      throw new ConflictError('Cannot cancel completed trip');
    }

    const cancelled = await prisma.trip.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason,
        cancellationSource: source,
        cancelledAt: new Date(),
        updatedBy: actorId,
      },
      include: this.defaultIncludes(),
    });

    await prisma.tripEvent.create({
      data: {
        tripId: id,
        eventType: 'CANCELLED',
        description: reason,
      },
    });

    return cancelled;
  }

  async addEvent(tripId, payload, actorId) {
    await this.ensureTrip(tripId);
    return prisma.tripEvent.create({
      data: {
        tripId,
        eventType: payload.eventType,
        description: payload.description,
        metadata: payload.metadata || undefined,
        createdBy: actorId,
      },
    });
  }

  async listEvents(tripId) {
    await this.ensureTrip(tripId);
    return prisma.tripEvent.findMany({
      where: { tripId },
      orderBy: { recordedAt: 'asc' },
    });
  }

  async addWaypoint(tripId, payload) {
    await this.ensureTrip(tripId);

    let sequence = payload.sequence;
    if (!sequence) {
      const count = await prisma.tripWaypoint.count({
        where: { tripId },
      });
      sequence = count + 1;
    }

    return prisma.tripWaypoint.create({
      data: {
        tripId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        sequence,
      },
    });
  }

  async listWaypoints(tripId) {
    await this.ensureTrip(tripId);
    return prisma.tripWaypoint.findMany({
      where: { tripId },
      orderBy: { sequence: 'asc' },
    });
  }

  async ensureTrip(id) {
    const trip = await prisma.trip.findFirst({
      where: { id, deletedAt: null },
    });

    if (!trip) {
      throw new NotFoundError('Trip');
    }

    return trip;
  }

  async ensureDriver(driverId) {
    const driver = await prisma.driver.findFirst({
      where: { id: driverId, deletedAt: null },
    });
    if (!driver) {
      throw new NotFoundError('Driver');
    }
  }

  defaultIncludes() {
    return {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      driver: {
        select: {
          id: true,
          status: true,
          isOnline: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          vehicle: true,
        },
      },
      payments: true,
    };
  }
}

module.exports = new TripService();

