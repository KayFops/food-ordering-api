const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Registration successful', data: result });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  sendSuccess(res, { message: 'Login successful', data: result });
});

const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Profile retrieved', data: req.user });
});

module.exports = { register, login, me };
