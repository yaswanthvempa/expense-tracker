/**
 * Wraps an async Express controller function and forwards any thrown error
 * to the centralized Express error middleware via next(err).
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
