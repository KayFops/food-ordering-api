const ApiError = require('../utils/ApiError');
const { nodeEnv } = require('../config/env');

// Unknown route -> 404 in the standard error format.
function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// Central error handler. Converts every kind of error into
// { success: false, message, data: null, errors? } and never leaks
// raw database errors or stack traces to the client.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Something went wrong. Please try again later.';
  let errors;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors || undefined;
  } else if (err.name === 'CastError') {
    // e.g. /api/foods/not-an-id
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation (backup to Joi)
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    // Duplicate key from a unique index
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token. Please log in again.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  if (statusCode === 500 && nodeEnv !== 'test') {
    console.error(err); // log the real error on the server only
  }

  const body = { success: false, message, data: null };
  if (errors) body.errors = errors;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
