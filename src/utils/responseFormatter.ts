/**
 * Standardized API response formatter
 * Ensures consistent response structure across all endpoints
 */

const responseFormatter = {
  /**
   * Success response
   * @param {Object} res - Express response object
   * @param {*} data - Response data
   * @param {string} message - Success message
   * @param {number} statusCode - HTTP status code (default: 200)
   */
  success: (res, data = null, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    });
  },

  /**
   * Error response
   * @param {Object} res - Express response object
   * @param {string} message - Error message
   * @param {number} statusCode - HTTP status code (default: 500)
   * @param {*} errors - Additional error details
   */
  error: (res, message = 'Internal Server Error', statusCode = 500, errors = null) => {
    const response = {
      success: false,
      message,
      timestamp: new Date().toISOString(),
    };

    if (errors) {
      response.errors = errors;
    }

    // Don't expose error details in production
    if (process.env.NODE_ENV === 'production' && statusCode === 500) {
      response.message = 'Internal Server Error';
      response.errors = null;
    }

    return res.status(statusCode).json(response);
  },

  /**
   * Paginated response
   * @param {Object} res - Express response object
   * @param {*} data - Array of data items
   * @param {Object} pagination - Pagination metadata
   * @param {string} message - Success message
   */
  paginated: (res, data, pagination, message = 'Success') => {
    return res.status(200).json({
      success: true,
      message,
      data,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: pagination.total,
        totalPages: pagination.totalPages,
        hasNext: pagination.hasNext,
        hasPrev: pagination.hasPrev,
      },
      timestamp: new Date().toISOString(),
    });
  },
};

module.exports = responseFormatter;

