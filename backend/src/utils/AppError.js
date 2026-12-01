class AppError extends Error {
  /**
   * Custom operational error with HTTP status code.
   * @param {string} message - User-friendly error message
   * @param {number} statusCode - HTTP status code (e.g. 400, 401, 403, 404, 409)
   * @param {Array|Object|null} details - Optional validation or field error details
   */
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
