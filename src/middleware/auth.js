const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret } = require('../config/env');

// protect: requires "Authorization: Bearer <token>". Verifies the JWT,
// loads the user and attaches it to req.user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Authentication required. Provide a Bearer token.');
  }

  const payload = jwt.verify(token, jwtSecret); // throws on invalid/expired token
  const user = await User.findById(payload.id);
  if (!user) throw ApiError.unauthorized('The user for this token no longer exists');

  req.user = user;
  next();
});

// authorize('admin'): only lets through users whose role is in the list.
// Must run after protect.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  return next();
};

module.exports = { protect, authorize };
