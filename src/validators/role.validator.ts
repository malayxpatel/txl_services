const { z } = require('zod');

const roleSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(255).optional(),
  priority: z.number().int().optional(),
  isDefault: z.boolean().optional(),
  permissionIds: z.array(z.string().uuid()).optional(),
});

const createRoleSchema = z.object({
  body: roleSchema,
});

const updateRoleSchema = z.object({
  body: roleSchema.partial().extend({
    permissionIds: z.array(z.string().uuid()).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const roleIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const assignRoleSchema = z.object({
  body: z.object({
    userId: z.string().uuid(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const assignPermissionsSchema = z.object({
  body: z.object({
    permissionIds: z.array(z.string().uuid()).min(1),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const createPermissionSchema = z.object({
  body: z.object({
    name: z.string().min(3),
    description: z.string().max(255).optional(),
    resource: z.string().min(2),
    action: z.string().min(2),
  }),
});

const updatePermissionSchema = z.object({
  body: z.object({
    description: z.string().max(255).optional(),
    resource: z.string().min(2).optional(),
    action: z.string().min(2).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const permissionIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const roleUserParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    userId: z.string().uuid(),
  }),
});

const userIdParamSchema = z.object({
  params: z.object({
    userId: z.string().uuid(),
  }),
});

const listRolesSchema = z.object({
  query: z.object({
    page: z.string().regex(/^[0-9]+$/).optional(),
    limit: z.string().regex(/^[0-9]+$/).optional(),
    search: z.string().max(120).optional(),
    includeDeleted: z.enum(['true', 'false']).optional(),
  }),
});

const validate =
  (schema) =>
  (req, res, next) => {
    try {
      schema.parse({
        body: req.body,
        params: req.params,
        query: req.query,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors,
          timestamp: new Date().toISOString(),
        });
      }
      next(error);
    }
  };

module.exports = {
  validateCreateRole: validate(createRoleSchema),
  validateUpdateRole: validate(updateRoleSchema),
  validateRoleIdParam: validate(roleIdParamSchema),
  validateAssignRole: validate(assignRoleSchema),
  validateAssignPermissions: validate(assignPermissionsSchema),
  validateCreatePermission: validate(createPermissionSchema),
  validateUpdatePermission: validate(updatePermissionSchema),
  validatePermissionIdParam: validate(permissionIdParamSchema),
  validateListRoles: validate(listRolesSchema),
  validateRoleUserParam: validate(roleUserParamSchema),
  validateUserIdParam: validate(userIdParamSchema),
};

