const { z } = require('zod');

const rangeSchema = z
  .enum(['24h', '7d', '30d', '90d', 'custom'])
  .optional()
  .default('7d');

const kpiQuerySchema = z.object({
  query: z.object({
    range: rangeSchema,
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
});

const snapshotCreateSchema = z.object({
  body: z.object({
    label: z.string().min(3).max(120),
    range: rangeSchema,
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    metadata: z.record(z.any()).optional(),
  }),
});

const snapshotsListSchema = z.object({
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
  validateKpiQuery: validate(kpiQuerySchema),
  validateSnapshotCreate: validate(snapshotCreateSchema),
  validateSnapshotList: validate(snapshotsListSchema),
};

