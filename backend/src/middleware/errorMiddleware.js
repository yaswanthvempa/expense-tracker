const env = require('../config/env');

/**
 * Centralized Express error handler.
 * Maps known PostgreSQL error codes and operational AppErrors into clean JSON responses.
 */
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  // Map common PostgreSQL error codes to understandable HTTP responses
  if (err.code === '23505') {
    statusCode = 409;
    message = 'A duplicate record already exists.';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced record does not exist.';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input value violates database constraints.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid ID or data format provided.';
  } else if (err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Database service is currently unavailable.';
  }

  // Never log passwords or sensitive secrets; log unexpected 500s cleanly
  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Server Error]', err.message);
  }

  const payload = {
    success: false,
    message,
  };

  if (details) {
    payload.errors = details;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;
