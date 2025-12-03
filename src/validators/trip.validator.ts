const { z } = require('zod');

const tripStatuses = [
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
];

const tripTypes = ['STANDARD', 'PREMIUM', 'POOL', 'DELIVERY'];
const cancellationSources = ['USER', 'DRIVER', 'SYSTEM', 'ADMIN'];

const locationSchema = z.object({
  address: z.string().min(3),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const createTripSchema = z.object({
  body: z.object({
    userId: z.string().uuid(),
    driverId: z.string().uuid().optional(),
    pickup: locationSchema,
    dropoff: locationSchema,
    distance: z.number().positive(),
    duration: z.number().positive(),
    fare: z.number().positive(),
    tripType: z.enum(tripTypes).optional(),
    surgeMultiplier: z.number().min(1).optional(),
    notes: z.string().max(255).optional(),
  }),
});

const listTripsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^[0-9]+$/).optional(),
    limit: z.string().regex(/^[0-9]+$/).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    status: z.enum(tripStatuses).optional(),
    userId: z.string().uuid().optional(),
    driverId: z.string().uuid().optional(),
    tripType: z.enum(tripTypes).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    search: z.string().max(120).optional(),
  }),
});

const tripIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

const assignDriverSchema = z.object({
  body: z.object({
    driverId: z.string().uuid(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(tripStatuses),
    note: z.string().max(255).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const cancelTripSchema = z.object({
  body: z.object({
    reason: z.string().max(255),
    source: z.enum(cancellationSources),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const tripEventSchema = z.object({
  body: z.object({
    eventType: z.string().min(3),
    description: z.string().max(255).optional(),
    metadata: z.record(z.any()).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

const waypointSchema = z.object({
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    sequence: z.number().int().positive().optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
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
  validateCreateTrip: validate(createTripSchema),
  validateListTrips: validate(listTripsSchema),
  validateTripIdParam: validate(tripIdParamSchema),
  validateAssignDriver: validate(assignDriverSchema),
  validateUpdateTripStatus: validate(updateStatusSchema),
  validateCancelTrip: validate(cancelTripSchema),
  validateTripEvent: validate(tripEventSchema),
  validateTripWaypoint: validate(waypointSchema),
};

