/**
 * Pagination utility functions
 * Handles pagination logic for database queries
 */

/**
 * Parse pagination parameters from query string
 * @param {Object} query - Express query object
 * @returns {Object} Pagination parameters
 */
const parsePaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Calculate pagination metadata
 * @param {number} total - Total number of records
 * @param {number} page - Current page number
 * @param {number} limit - Items per page
 * @returns {Object} Pagination metadata
 */
const getPaginationMetadata = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

/**
 * Parse sorting parameters from query string
 * @param {Object} query - Express query object
 * @param {Array} allowedFields - Allowed fields for sorting
 * @param {string} defaultSort - Default sort field
 * @param {string} defaultOrder - Default sort order (asc/desc)
 * @returns {Object} Sort object for Prisma
 */
const parseSortParams = (query, allowedFields = [], defaultSort = 'createdAt', defaultOrder = 'desc') => {
  let sortBy = query.sortBy || defaultSort;
  let sortOrder = (query.sortOrder || defaultOrder).toLowerCase();

  // Validate sort field
  if (allowedFields.length > 0 && !allowedFields.includes(sortBy)) {
    sortBy = defaultSort;
  }

  // Validate sort order
  if (!['asc', 'desc'].includes(sortOrder)) {
    sortOrder = defaultOrder;
  }

  return {
    [sortBy]: sortOrder,
  };
};

/**
 * Build Prisma where clause with common filters
 * @param {Object} query - Express query object
 * @param {Object} options - Filter options
 * @returns {Object} Prisma where clause
 */
const buildWhereClause = (query, options = {}) => {
  const where = {};

  // Soft delete filter
  if (options.includeDeleted !== true) {
    where.deletedAt = null;
  }

  // Date range filter
  if (query.startDate || query.endDate) {
    where.createdAt = {};
    if (query.startDate) {
      where.createdAt.gte = new Date(query.startDate);
    }
    if (query.endDate) {
      where.createdAt.lte = new Date(query.endDate);
    }
  }

  // Status filter
  if (query.status) {
    where.status = query.status;
  }

  // Search filter (if searchable fields provided)
  if (query.search && options.searchableFields) {
    where.OR = options.searchableFields.map(field => ({
      [field]: {
        contains: query.search,
        mode: 'insensitive',
      },
    }));
  }

  // Custom filters
  if (options.customFilters) {
    Object.assign(where, options.customFilters);
  }

  return where;
};

module.exports = {
  parsePaginationParams,
  getPaginationMetadata,
  parseSortParams,
  buildWhereClause,
};

