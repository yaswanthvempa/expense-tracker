const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies the Bearer JWT from the Authorization header,
 * confirms the user exists in PostgreSQL, and attaches req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Your session has expired. Please log in again.', 401);
    }
    throw new AppError('Invalid authentication token.', 401);
  }

  const result = await db.query(
    `SELECT id, full_name, email, currency, monthly_income_goal, created_at
     FROM expense_tracker.users
     WHERE id = $1`,
    [decoded.userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User account no longer exists.', 401);
  }

  req.user = result.rows[0];
  next();
});

module.exports = authenticate;
