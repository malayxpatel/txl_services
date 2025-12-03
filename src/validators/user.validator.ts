const { z } = require('zod');

const genders = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'];
const roles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SUPPORT', 'DRIVER', 'USER'];
const statuses = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'];

const addressSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().max(50).optional(),
  addressLine1: z.string().min(1).max(255),
  addressLine2: z.string().max(255).optional(),
  city: z.string().min(1).max(120),
  state: z.string().max(120).optional(),
  country: z.string().min(2).max(120),
  postalCode: z.string().max(20).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isPrimary: z.boolean().optional(),
});

const profileSchema = z.object({
  dateOfBirth: z.string().datetime().optional(),
  gender: z.enum(genders).optional(),
  preferredLanguage: z.string().max(10).optional(),
  avatarUrl: z.string().url().optional(),
  emergencyContactName: z.string().max(120).optional(),
  emergencyContactPhone: z.string().max(20).optional(),
  marketingOptIn: z.boolean().optional(),
});

const preferenceSchema = z.object({
  preferredPayment: z.string().optional(),
  ridePreferences: z.record(z.any()).optional(),
  accessibilityNeeds: z.record(z.any()).optional(),
  communicationPrefs: z.record(z.any()).optional(),
});

const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z
      .string()
      .min(8)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    firstName: z.string().min(1).max(120),
    lastName: z.string().min(1).max(120),
    phone: z.string().max(20).optional(),
    role: z.enum(roles).optional().default('USER'),
    status: z.enum(statuses).optional().default('PENDING_VERIFICATION'),
    profile: profileSchema.optional(),
    addresses: z.array(addressSchema).optional(),
    preference: preferenceSchema.optional(),
  }),
});

const updateUserSchema = z.object({
  body: z.object({
    email: z.string().email().optional(),
    firstName: z.string().min(1).max(120).optional(),
    lastName: z.string().min(1).max(120).optional(),
    phone: z.string().max(20).optional(),
    role: z.enum(roles).optional(),
    status: z.enum(statuses).optional(),
    profile: profileSchema.optional(),
    addresses: z.array(addressSchema).optional(),
    preference: preferenceSchema.optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(statuses),
    reason: z.string().max(255).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const getUserParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const listUsersSchema = z.object({
  query: z.object({
    page: z.string().regex(/^[0-9]+$/).optional(),
    limit: z.string().regex(/^[0-9]+$/).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    role: z.enum(roles).optional(),
    status: z.enum(statuses).optional(),
    includeDeleted: z.enum(['true', 'false']).optional(),
    search: z.string().max(120).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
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
  validateCreateUser: validate(createUserSchema),
  validateUpdateUser: validate(updateUserSchema),
  validateUpdateUserStatus: validate(updateStatusSchema),
  validateGetUserById: validate(getUserParamsSchema),
  validateListUsers: validate(listUsersSchema),
};

