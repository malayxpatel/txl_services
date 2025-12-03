const bcrypt = require('bcryptjs');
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

class DriverService {
  async listDrivers(query = {}) {
    const includeDeleted = query.includeDeleted === 'true';
    const { page, limit, skip } = parsePaginationParams(query);
    const sort = parseSortParams(
      query,
      ['createdAt', 'status', 'totalTrips', 'rating', 'isOnline'],
      'createdAt',
      'desc'
    );

    const where = buildWhereClause(query, {
      includeDeleted,
      searchableFields: ['licenseNumber', 'vehicleNumber'],
    });

    if (query.status) {
      where.status = query.status;
    }

    const [total, drivers] = await prisma.$transaction([
      prisma.driver.count({ where }),
      prisma.driver.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort,
        include: this.defaultIncludes(),
      }),
    ]);

    return {
      data: drivers.map(this.mapDriver),
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getDriverById(id) {
    const driver = await prisma.driver.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...this.defaultIncludes(),
        payouts: {
          take: 5,
          orderBy: { payoutDate: 'desc' },
        },
        shifts: {
          take: 5,
          orderBy: { startedAt: 'desc' },
        },
      },
    });

    if (!driver) {
      throw new NotFoundError('Driver');
    }

    return this.mapDriver(driver);
  }

  async createDriver(payload, actorId) {
    return prisma.$transaction(async (tx) => {
      let userId = payload.userId;

      if (payload.userId) {
        const user = await tx.user.findUnique({
          where: { id: payload.userId },
        });

        if (!user) {
          throw new NotFoundError('User');
        }

        const existingDriver = await tx.driver.findFirst({
          where: { userId: payload.userId, deletedAt: null },
        });

        if (existingDriver) {
          throw new ConflictError('Driver already exists for this user');
        }
      } else if (payload.user) {
        const existingUser = await tx.user.findFirst({
          where: {
            OR: [
              { email: payload.user.email },
              ...(payload.user.phone ? [{ phone: payload.user.phone }] : []),
            ],
          },
        });

        if (existingUser) {
          throw new ConflictError('User email/phone already exists');
        }

        const passwordHash = await bcrypt.hash(payload.user.password, 12);
        const newUser = await tx.user.create({
          data: {
            email: payload.user.email,
            passwordHash,
            firstName: payload.user.firstName,
            lastName: payload.user.lastName,
            phone: payload.user.phone,
            role: 'DRIVER',
            status: 'ACTIVE',
            createdBy: actorId,
          },
        });
        userId = newUser.id;
      } else {
        throw new AppError('User payload missing', 400);
      }

      const driver = await tx.driver.create({
        data: {
          userId,
          licenseNumber: payload.licenseNumber,
          licenseExpiry: new Date(payload.licenseExpiry),
          vehicleType: payload.vehicleType,
          vehicleNumber: payload.vehicleNumber,
          status: payload.status || 'PENDING_VERIFICATION',
          createdBy: actorId,
        },
      });

      if (payload.vehicle) {
        const vehicle = await tx.vehicle.create({
          data: {
            ...payload.vehicle,
            driverId: driver.id,
            createdBy: actorId,
          },
        });
        await tx.driver.update({
          where: { id: driver.id },
          data: { vehicleId: vehicle.id },
        });
      }

      if (payload.documents?.length) {
        await Promise.all(
          payload.documents.map((doc) =>
            tx.driverDocument.create({
              data: {
                driverId: driver.id,
                documentType: doc.documentType,
                documentUrl: doc.documentUrl,
                status: doc.status || 'PENDING',
                expiryDate: doc.expiryDate ? new Date(doc.expiryDate) : null,
                rejectionReason: doc.rejectionReason,
                createdBy: actorId,
              },
            })
          )
        );
      }

      logger.info(`Driver created by ${actorId}: ${driver.id}`);

      return this.getDriverById(driver.id);
    });
  }

  async updateDriver(id, payload, actorId) {
    await this.ensureDriverExists(id);

    return prisma.$transaction(async (tx) => {
      await tx.driver.update({
        where: { id },
        data: {
          vehicleType: payload.vehicleType,
          vehicleNumber: payload.vehicleNumber,
          licenseExpiry: payload.licenseExpiry
            ? new Date(payload.licenseExpiry)
            : undefined,
          status: payload.status,
          updatedBy: actorId,
        },
      });

      if (payload.vehicle) {
        let vehicleId = payload.vehicleId;
        if (vehicleId) {
          await tx.vehicle.update({
            where: { id: vehicleId },
            data: {
              ...payload.vehicle,
              updatedBy: actorId,
            },
          });
        } else {
          const vehicle = await tx.vehicle.create({
            data: {
              ...payload.vehicle,
              driverId: id,
              createdBy: actorId,
            },
          });
          vehicleId = vehicle.id;
        }

        await tx.driver.update({
          where: { id },
          data: { vehicleId },
        });
      }
    });
  }

  async updateStatus(id, status, actorId, reason) {
    await this.ensureDriverExists(id);
    await prisma.driver.update({
      where: { id },
      data: {
        status,
        updatedBy: actorId,
      },
    });

    logger.info(`Driver status updated by ${actorId}: ${id} -> ${status}`, { reason });
    return this.getDriverById(id);
  }

  async updateLocation(id, latitude, longitude) {
    await this.ensureDriverExists(id);
    await prisma.driver.update({
      where: { id },
      data: {
        currentLat: latitude,
        currentLng: longitude,
        lastLocationUpdate: new Date(),
      },
    });
    return this.getDriverById(id);
  }

  async addDocument(driverId, payload, actorId) {
    await this.ensureDriverExists(driverId);
    return prisma.driverDocument.create({
      data: {
        driverId,
        documentType: payload.documentType,
        documentUrl: payload.documentUrl,
        status: payload.status || 'PENDING',
        expiryDate: payload.expiryDate ? new Date(payload.expiryDate) : null,
        rejectionReason: payload.rejectionReason,
        createdBy: actorId,
      },
    });
  }

  async updateDocument(driverId, documentId, payload, actorId) {
    await this.ensureDriverExists(driverId);
    const document = await prisma.driverDocument.findFirst({
      where: { id: documentId, driverId },
    });

    if (!document) {
      throw new NotFoundError('Driver document');
    }

    return prisma.driverDocument.update({
      where: { id: documentId },
      data: {
        documentType: payload.documentType,
        documentUrl: payload.documentUrl,
        status: payload.status || document.status,
        expiryDate: payload.expiryDate ? new Date(payload.expiryDate) : null,
        rejectionReason: payload.rejectionReason,
        updatedBy: actorId,
      },
    });
  }

  async deleteDocument(driverId, documentId) {
    await this.ensureDriverExists(driverId);
    const document = await prisma.driverDocument.findFirst({
      where: { id: documentId, driverId },
    });

    if (!document) {
      throw new NotFoundError('Driver document');
    }

    await prisma.driverDocument.delete({
      where: { id: documentId },
    });
  }

  async listPayouts(driverId, query = {}) {
    await this.ensureDriverExists(driverId);
    const { page, limit, skip } = parsePaginationParams(query);

    const [total, payouts] = await prisma.$transaction([
      prisma.driverPayout.count({ where: { driverId } }),
      prisma.driverPayout.findMany({
        where: { driverId },
        skip,
        take: limit,
        orderBy: { payoutDate: 'desc' },
      }),
    ]);

    return {
      data: payouts,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async createPayout(driverId, payload, actorId) {
    await this.ensureDriverExists(driverId);
    return prisma.driverPayout.create({
      data: {
        driverId,
        amount: payload.amount,
        currency: payload.currency || 'USD',
        payoutMethod: payload.payoutMethod || 'BANK_TRANSFER',
        payoutDate: payload.payoutDate ? new Date(payload.payoutDate) : new Date(),
        reference: payload.reference,
        status: 'PENDING',
        createdBy: actorId,
      },
    });
  }

  async startShift(driverId, actorId) {
    await this.ensureDriverExists(driverId);
    const existing = await prisma.driverShift.findFirst({
      where: { driverId, status: 'OPEN' },
    });

    if (existing) {
      throw new ConflictError('Driver already has an open shift');
    }

    return prisma.driverShift.create({
      data: {
        driverId,
        startedAt: new Date(),
        status: 'OPEN',
        createdBy: actorId,
      },
    });
  }

  async endShift(driverId, shiftId, actorId) {
    await this.ensureDriverExists(driverId);
    const shift = await prisma.driverShift.findFirst({
      where: { id: shiftId, driverId },
    });

    if (!shift) {
      throw new NotFoundError('Driver shift');
    }

    if (shift.status === 'CLOSED') {
      throw new ConflictError('Shift already closed');
    }

    return prisma.driverShift.update({
      where: { id: shiftId },
      data: {
        endedAt: new Date(),
        status: 'CLOSED',
        updatedBy: actorId,
      },
    });
  }

  async listShifts(driverId, query = {}) {
    await this.ensureDriverExists(driverId);
    const { page, limit, skip } = parsePaginationParams(query);

    const [total, shifts] = await prisma.$transaction([
      prisma.driverShift.count({ where: { driverId } }),
      prisma.driverShift.findMany({
        where: { driverId },
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
      }),
    ]);

    return {
      data: shifts,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getDriverTrips(driverId, query = {}) {
    await this.ensureDriverExists(driverId);
    const { page, limit, skip } = parsePaginationParams(query);
    const sort = parseSortParams(query, ['createdAt', 'status'], 'createdAt', 'desc');

    const where = {
      driverId,
      deletedAt: null,
    };

    if (query.status) {
      where.status = query.status;
    }

    const [total, trips] = await prisma.$transaction([
      prisma.trip.count({ where }),
      prisma.trip.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          payments: true,
        },
      }),
    ]);

    return {
      data: trips,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async ensureDriverExists(id) {
    const driver = await prisma.driver.findFirst({
      where: { id, deletedAt: null },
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
          phone: true,
          status: true,
        },
      },
      documents: true,
      vehicle: true,
    };
  }

  mapDriver(driver) {
    if (!driver) return null;
    return driver;
  }
}

module.exports = new DriverService();

