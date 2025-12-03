const { z } = require('zod');

const driverStatuses = [
  'ONLINE',
  'OFFLINE',
  'BUSY',
  'AWAY',
  'SUSPENDED',
  'PENDING_VERIFICATION',
];

const documentStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'];

const createUserSchema = z.object({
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
});

const documentSchema = z.object({
  id: z.string().uuid().optional(),
  documentType: z.string().min(1),
  documentUrl: z.string().url(),
  status: z.enum(documentStatuses).optional(),
  expiryDate: z.string().datetime().optional(),
  rejectionReason: z.string().max(255).optional(),
});

const vehicleSchema = z.object({
  id: z.string().uuid().optional(),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().min(1990).max(new Date().getFullYear() + 1),
  color: z.string().optional(),
  licensePlate: z.string().min(1),
  type: z.string().optional(),
  capacity: z.number().min(1).max(8).optional(),
  features: z.record(z.any()).optional(),
  insuranceExpiry: z.string().datetime().optional(),
  registrationExpiry: z.string().datetime().optional(),
});

const createDriverSchema = z.object({
  body: z.object({
    userId: z.string().uuid().optional(),
    user: createUserSchema.optional(),
    licenseNumber: z.string().min(5),
    licenseExpiry: z.string().datetime(),
    vehicleType: z.string().min(2),
    vehicleNumber: z.string().min(3),
    status: z.enum(driverStatuses).optional(),
    documents: z.array(documentSchema).optional(),
    vehicle: vehicleSchema.optional(),
  }).refine((data) => data.userId || data.user, {
    message: 'Either userId or user payload is required',
    path: ['userId'],
  }),
});

const updateDriverSchema = z.object({
  body: z.object({
    vehicleType: z.string().min(2).optional(),
    vehicleNumber: z.string().min(3).optional(),
    licenseExpiry: z.string().datetime().optional(),
    status: z.enum(driverStatuses).optional(),
    vehicleId: z.string().uuid().optional(),
    vehicle: vehicleSchema.optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateDriverStatusSchema = z.object({
  body: z.object({
    status: z.enum(driverStatuses),
    reason: z.string().max(255).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateLocationSchema = z.object({
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const driverIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const listDriversSchema = z.object({
  query: z.object({
    page: z.string().regex(/^[0-9]+$/).optional(),
    limit: z.string().regex(/^[0-9]+$/).optional(),
    status: z.enum(driverStatuses).optional(),
    search: z.string().max(120).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    includeDeleted: z.enum(['true', 'false']).optional(),
  }),
});

const createDocumentSchema = z.object({
  body: documentSchema.omit({ id: true }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateDocumentSchema = z.object({
  body: documentSchema.omit({ id: true }),
  params: z.object({
    id: z.string().uuid(),
    documentId: z.string().uuid(),
  }),
});

const payoutSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    currency: z.string().default('USD'),
    payoutMethod: z.string().optional(),
    reference: z.string().optional(),
    payoutDate: z.string().datetime().optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const shiftIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    shiftId: z.string().uuid(),
  }),
});

const listPayoutsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  query: z.object({
    page: z.string().regex(/^[0-9]+$/).optional(),
    limit: z.string().regex(/^[0-9]+$/).optional(),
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
  validateCreateDriver: validate(createDriverSchema),
  validateUpdateDriver: validate(updateDriverSchema),
  validateUpdateDriverStatus: validate(updateDriverStatusSchema),
  validateDriverLocation: validate(updateLocationSchema),
  validateDriverIdParam: validate(driverIdParamSchema),
  validateListDrivers: validate(listDriversSchema),
  validateCreateDriverDocument: validate(createDocumentSchema),
  validateUpdateDriverDocument: validate(updateDocumentSchema),
  validateCreatePayout: validate(payoutSchema),
  validateShiftIdParam: validate(shiftIdParamSchema),
  validateListPayouts: validate(listPayoutsSchema),
};

