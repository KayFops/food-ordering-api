const orderService = require('../services/order.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

// ---- Customer ----
const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createFromCart(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Order placed successfully', data: order });
});

const myOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.listForUser(req.user._id, req.query);
  sendSuccess(res, { message: 'Orders retrieved', data: orders, meta });
});

const myOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getForUser(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Order retrieved', data: order });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelByUser(req.user._id, req.params.id);
  sendSuccess(res, { message: 'Order cancelled', data: order });
});

// ---- Admin ----
const allOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.listAll(req.query);
  sendSuccess(res, { message: 'Orders retrieved', data: orders, meta });
});

const anyOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getById(req.params.id);
  sendSuccess(res, { message: 'Order retrieved', data: order });
});

const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.id, req.body.status, req.user._id);
  sendSuccess(res, { message: `Order status updated to '${order.status}'`, data: order });
});

module.exports = { placeOrder, myOrders, myOrder, cancelOrder, allOrders, anyOrder, updateStatus };
