const { Joi, paginationQuery } = require('./common');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../models/Order');

const createOrder = Joi.object({
  // Optional: falls back to the address saved on the user's profile.
  deliveryAddress: Joi.string().trim().min(5).max(200),
  paymentMethod: Joi.string().valid(...PAYMENT_METHODS).default('cash_on_delivery'),
});

const listOrders = Joi.object({
  ...paginationQuery,
  status: Joi.string().valid(...ORDER_STATUSES),
});

const updateStatus = Joi.object({
  status: Joi.string().valid(...ORDER_STATUSES).required(),
});

module.exports = { createOrder, listOrders, updateStatus };
