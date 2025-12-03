const prisma = require('../config/database');
const logger = require('../config/logger');
const {
  parsePaginationParams,
  buildWhereClause,
  getPaginationMetadata,
} = require('../utils/pagination');
const { NotFoundError, ConflictError } = require('../utils/errors');

class RoleService {
  async listRoles(query = {}) {
    const includeDeleted = query.includeDeleted === 'true';
    const { page, limit, skip } = parsePaginationParams(query);
    const where = buildWhereClause(query, {
      includeDeleted,
      searchableFields: ['name', 'description'],
    });

    const [total, roles] = await prisma.$transaction([
      prisma.role.count({ where }),
      prisma.role.findMany({
        where,
        skip,
        take: limit,
        orderBy: { priority: 'desc' },
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
          userRoles: true,
        },
      }),
    ]);

    return {
      data: roles.map(this.mapRole),
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async getRoleById(id) {
    const role = await prisma.role.findFirst({
      where: { id, deletedAt: null },
      include: {
        permissions: {
          include: { permission: true },
        },
        userRoles: {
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
      },
    });

    if (!role) {
      throw new NotFoundError('Role');
    }

    return this.mapRole(role);
  }

  async createRole(payload, actorId) {
    const existing = await prisma.role.findUnique({
      where: { name: payload.name },
    });

    if (existing) {
      throw new ConflictError('Role name already exists');
    }

    const role = await prisma.role.create({
      data: {
        name: payload.name,
        description: payload.description,
        priority: payload.priority ?? 0,
        isDefault: payload.isDefault ?? false,
        createdBy: actorId,
        permissions: payload.permissionIds
          ? {
              create: payload.permissionIds.map((permissionId) => ({
                permissionId,
                createdBy: actorId,
              })),
            }
          : undefined,
      },
      include: {
        permissions: {
          include: { permission: true },
        },
      },
    });

    logger.info(`Role created by ${actorId}: ${role.id}`);

    return this.mapRole(role);
  }

  async updateRole(id, payload, actorId) {
    await this.ensureRoleExists(id);

    const role = await prisma.role.update({
      where: { id },
      data: {
        name: payload.name,
        description: payload.description,
        priority: payload.priority,
        isDefault: payload.isDefault,
        updatedBy: actorId,
      },
    });

    if (payload.permissionIds) {
      await prisma.rolePermission.deleteMany({
        where: { roleId: id },
      });

      await prisma.rolePermission.createMany({
        data: payload.permissionIds.map((permissionId) => ({
          roleId: id,
          permissionId,
          createdBy: actorId,
        })),
      });
    }

    return this.getRoleById(role.id);
  }

  async deleteRole(id, actorId) {
    await this.ensureRoleExists(id);

    await prisma.role.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: actorId,
      },
    });
  }

  async assignRoleToUser(roleId, userId, actorId) {
    await this.ensureRoleExists(roleId);
    await this.ensureUserExists(userId);

    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      update: {
        assignedBy: actorId,
      },
      create: {
        userId,
        roleId,
        assignedBy: actorId,
      },
    });

    logger.info(`Role ${roleId} assigned to user ${userId} by ${actorId}`);

    return this.getRoleById(roleId);
  }

  async removeRoleFromUser(roleId, userId) {
    await prisma.userRole.deleteMany({
      where: {
        roleId,
        userId,
      },
    });
  }

  async listUserRoles(userId) {
    await this.ensureUserExists(userId);

    const roles = await prisma.userRole.findMany({
      where: { userId },
      include: {
        role: true,
      },
    });

    return roles.map((assignment) => ({
      id: assignment.role.id,
      name: assignment.role.name,
      description: assignment.role.description,
      assignedAt: assignment.assignedAt,
      assignedBy: assignment.assignedBy,
    }));
  }

  async ensureRoleExists(id) {
    const role = await prisma.role.findFirst({
      where: { id, deletedAt: null },
    });

    if (!role) {
      throw new NotFoundError('Role');
    }
  }

  async ensureUserExists(id) {
    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });

    if (!user) {
      throw new NotFoundError('User');
    }
  }

  mapRole(role) {
    if (!role) return null;
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      priority: role.priority,
      isDefault: role.isDefault,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      permissions: role.permissions?.map((rp) => rp.permission) ?? [],
      userCount: role.userRoles ? role.userRoles.length : undefined,
    };
  }
}

module.exports = new RoleService();

