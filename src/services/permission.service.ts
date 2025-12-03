const prisma = require('../config/database');
const logger = require('../config/logger');
const {
  parsePaginationParams,
  buildWhereClause,
  getPaginationMetadata,
} = require('../utils/pagination');
const { NotFoundError, ConflictError } = require('../utils/errors');

class PermissionService {
  async listPermissions(query = {}) {
    const { page, limit, skip } = parsePaginationParams(query);
    const where = buildWhereClause(query, {
      searchableFields: ['name', 'resource', 'action'],
    });

    const [total, permissions] = await prisma.$transaction([
      prisma.permission.count({ where }),
      prisma.permission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { resource: 'asc' },
        include: {
          assignments: true,
          rolePermissions: true,
        },
      }),
    ]);

    return {
      data: permissions.map((permission) => ({
        ...permission,
        userCount: permission.assignments.length,
        roleCount: permission.rolePermissions.length,
      })),
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getPermissionById(id) {
    const permission = await prisma.permission.findFirst({
      where: { id, deletedAt: null },
      include: {
        assignments: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        rolePermissions: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!permission) {
      throw new NotFoundError('Permission');
    }

    return permission;
  }

  async createPermission(payload, actorId) {
    const existing = await prisma.permission.findFirst({
      where: {
        resource: payload.resource,
        action: payload.action,
      },
    });

    if (existing) {
      throw new ConflictError('Permission with same resource/action exists');
    }

    const permission = await prisma.permission.create({
      data: {
        name: payload.name,
        description: payload.description,
        resource: payload.resource,
        action: payload.action,
        createdBy: actorId,
      },
    });

    logger.info(`Permission created by ${actorId}: ${permission.id}`);

    return permission;
  }

  async updatePermission(id, payload, actorId) {
    await this.ensurePermissionExists(id);

    const permission = await prisma.permission.update({
      where: { id },
      data: {
        description: payload.description,
        resource: payload.resource,
        action: payload.action,
        updatedBy: actorId,
      },
    });

    return permission;
  }

  async deletePermission(id) {
    await this.ensurePermissionExists(id);

    await prisma.permission.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  async ensurePermissionExists(id) {
    const permission = await prisma.permission.findFirst({
      where: { id, deletedAt: null },
    });

    if (!permission) {
      throw new NotFoundError('Permission');
    }
  }
}

module.exports = new PermissionService();

