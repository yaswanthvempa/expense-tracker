const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * Protects authentication endpoints (login & registration) from brute-force attempts.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.nodeEnv === 'test' ? 200 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

module.exports = {
  authRateLimiter,
};
