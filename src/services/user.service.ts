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

class UserService {
  async listUsers(query = {}) {
    const includeDeleted = query.includeDeleted === 'true';
    const { page, limit, skip } = parsePaginationParams(query);
    const sort = parseSortParams(
      query,
      ['createdAt', 'firstName', 'lastName', 'email', 'status'],
      'createdAt',
      'desc'
    );

    const where = buildWhereClause(query, {
      includeDeleted,
      searchableFields: ['email', 'firstName', 'lastName', 'phone'],
    });

    if (query.role) {
      where.role = query.role;
    }

    if (query.status) {
      where.status = query.status;
    }

    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: sort,
        include: {
          profile: true,
          addresses: {
            where: includeDeleted ? {} : { deletedAt: null },
          },
          preference: true,
        },
      }),
    ]);

    return {
      data: users.map(this.formatUser),
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getById(id, options = {}) {
    const user = await prisma.user.findFirst({
      where: {
        id,
        ...(options.includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        profile: true,
        addresses: true,
        preference: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    return this.formatUser(user);
  }

  async createUser(payload, actorId) {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: payload.email },
          ...(payload.phone ? [{ phone: payload.phone }] : []),
        ],
      },
    });

    if (existing) {
      throw new ConflictError('Email or phone already exists');
    }

    const passwordHash = await bcrypt.hash(payload.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: payload.email,
          passwordHash,
          firstName: payload.firstName,
          lastName: payload.lastName,
          phone: payload.phone,
          role: payload.role || 'USER',
          status: payload.status || 'PENDING_VERIFICATION',
          createdBy: actorId,
        },
      });

      if (payload.profile) {
        await tx.userProfile.create({
          data: {
            ...payload.profile,
            userId: createdUser.id,
            createdBy: actorId,
          },
        });
      }

      if (payload.preference) {
        await tx.userPreference.create({
          data: {
            ...payload.preference,
            userId: createdUser.id,
          },
        });
      }

      if (payload.addresses?.length) {
        await Promise.all(
          payload.addresses.map((address) =>
            tx.userAddress.create({
              data: {
                ...this.stripId(address),
                userId: createdUser.id,
                createdBy: actorId,
              },
            })
          )
        );
      }

      return createdUser;
    });

    logger.info(`User created by ${actorId}: ${user.id}`);

    return this.getById(user.id);
  }

  async updateUser(id, payload, actorId) {
    const user = await this.getById(id);

    if (payload.email && payload.email !== user.email) {
      const existing = await prisma.user.findFirst({
        where: {
          email: payload.email,
          NOT: { id },
        },
      });
      if (existing) {
        throw new ConflictError('Email already exists');
      }
    }

    if (payload.phone && payload.phone !== user.phone) {
      const existingPhone = await prisma.user.findFirst({
        where: {
          phone: payload.phone,
          NOT: { id },
        },
      });
      if (existingPhone) {
        throw new ConflictError('Phone already exists');
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          email: payload.email ?? user.email,
          firstName: payload.firstName ?? user.firstName,
          lastName: payload.lastName ?? user.lastName,
          phone: payload.phone ?? user.phone,
          role: payload.role ?? user.role,
          status: payload.status ?? user.status,
          updatedBy: actorId,
        },
      });

      if (payload.profile) {
        await tx.userProfile.upsert({
          where: { userId: id },
          create: {
            ...payload.profile,
            userId: id,
            createdBy: actorId,
          },
          update: {
            ...payload.profile,
            updatedBy: actorId,
          },
        });
      }

      if (payload.preference) {
        await tx.userPreference.upsert({
          where: { userId: id },
          create: {
            ...payload.preference,
            userId: id,
          },
          update: {
            ...payload.preference,
            updatedBy: actorId,
          },
        });
      }

      if (Array.isArray(payload.addresses)) {
        await Promise.all(
          payload.addresses.map((address) => {
            const { id: addressId, ...addressData } = address;
            if (addressId) {
              return tx.userAddress.update({
                where: { id: addressId },
                data: {
                  ...addressData,
                  updatedBy: actorId,
                },
              });
            }
            return tx.userAddress.create({
              data: {
                ...addressData,
                userId: id,
                createdBy: actorId,
              },
            });
          })
        );
      }
    });

    logger.info(`User updated by ${actorId}: ${id}`);

    return this.getById(id);
  }

  async updateStatus(id, status, actorId, reason) {
    await prisma.user.update({
      where: { id },
      data: {
        status,
        updatedBy: actorId,
      },
    });

    logger.info(`User status updated by ${actorId}: ${id} -> ${status}`, { reason });

    return this.getById(id);
  }

  async softDelete(id, actorId) {
    await prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: actorId,
      },
    });

    logger.info(`User soft deleted by ${actorId}: ${id}`);
  }

  async restore(id, actorId) {
    const user = await prisma.user.findFirst({
      where: { id, deletedAt: { not: null } },
    });

    if (!user) {
      throw new AppError('User is not deleted or does not exist', 400);
    }

    await prisma.user.update({
      where: { id },
      data: {
        deletedAt: null,
        updatedBy: actorId,
      },
    });

    logger.info(`User restored by ${actorId}: ${id}`);

    return this.getById(id);
  }

  async getUserTrips(id, query = {}) {
    await this.getById(id);
    const { page, limit, skip } = parsePaginationParams(query);
    const sort = parseSortParams(query, ['createdAt', 'status'], 'createdAt', 'desc');

    const where = {
      userId: id,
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
          driver: {
            select: {
              id: true,
              userId: true,
              status: true,
            },
          },
          payments: true,
          disputes: true,
        },
      }),
    ]);

    return {
      data: trips,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  formatUser(user) {
    if (!user) return null;
    const { passwordHash, refreshToken, ...rest } = user;
    return rest;
  }

  stripId(data = {}) {
    const { id, ...rest } = data;
    return rest;
  }
}

module.exports = new UserService();

