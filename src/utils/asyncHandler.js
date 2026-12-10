// Wraps an async route handler so any thrown error / rejected promise
// is passed to next() and reaches the central error handler.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
