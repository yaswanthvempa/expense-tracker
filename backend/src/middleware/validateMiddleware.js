const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Checks express-validator results and returns a structured 400 response
 * if any input field failed validation.
 */
function validateRequest(req, _res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new AppError(formatted[0].message, 400, formatted));
  }

  return next();
}

module.exports = validateRequest;
