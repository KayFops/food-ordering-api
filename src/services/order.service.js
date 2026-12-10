const Order = require('../models/Order');
const Cart = require('../models/Cart');
const ApiError = require('../utils/ApiError');
const cartService = require('./cart.service');
const { getPagination, buildMeta } = require('../utils/pagination');

// The order lifecycle. Each status lists the statuses it may move to.
// delivered and cancelled are final.
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};

const round2 = (n) => Math.round(n * 100) / 100;

// Checkout: turns the user's cart into an order.
async function createFromCart(user, { deliveryAddress, paymentMethod }) {
  const cart = await Cart.findOne({ user: user._id }).populate('items.food');
  if (!cart || cart.items.length === 0) {
    throw ApiError.badRequest('Your cart is empty. Add meals before placing an order.');
  }

  const address = deliveryAddress || user.address;
  if (!address) {
    throw ApiError.badRequest('A delivery address is required (none is saved on your profile)');
  }

  // Re-check every item and take prices from the database, never from the client.
  const unavailable = cart.items.filter((i) => !i.food || !i.food.isAvailable);
  if (unavailable.length) {
    const names = unavailable.map((i) => (i.food ? i.food.name : 'a removed meal')).join(', ');
    throw ApiError.badRequest(`Some meals in your cart are no longer available: ${names}. Remove them and try again.`);
  }

  const items = cart.items.map((i) => ({
    food: i.food._id,
    name: i.food.name,
    unitPrice: i.food.price,
    quantity: i.quantity,
    subtotal: round2(i.food.price * i.quantity),
  }));
  const totalAmount = round2(items.reduce((sum, i) => sum + i.subtotal, 0));

  const order = await Order.create({
    user: user._id,
    items,
    totalAmount,
    deliveryAddress: address,
    paymentMethod,
    status: 'pending',
    statusHistory: [{ status: 'pending', changedBy: user._id }],
  });

  await cartService.clear(user._id);
  return order;
}

async function list(filter, query) {
  if (query.status) filter.status = query.status;
  const pagination = getPagination(query);
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Order.countDocuments(filter),
  ]);
  return { orders, meta: buildMeta(pagination, total) };
}

// Customers only see their own orders.
const listForUser = (userId, query) => list({ user: userId }, query);
const listAll = (query) => list({}, query);

// Another customer's order returns 404, not 403, so we don't reveal it exists.
async function getForUser(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

async function getById(orderId) {
  const order = await Order.findById(orderId).populate('user', 'name email phone');
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

function applyStatus(order, newStatus, actorId) {
  const allowed = TRANSITIONS[order.status];
  if (!allowed.includes(newStatus)) {
    throw ApiError.badRequest(
      `Cannot change order status from '${order.status}' to '${newStatus}'.`
      + (allowed.length ? ` Allowed: ${allowed.join(', ')}.` : ' This order is closed.'),
    );
  }
  order.status = newStatus;
  order.statusHistory.push({ status: newStatus, changedBy: actorId });
}

// Customer cancellation: only their own order, only before the restaurant confirms it.
async function cancelByUser(userId, orderId) {
  const order = await getForUser(userId, orderId);
  if (order.status !== 'pending') {
    throw ApiError.badRequest(`Only pending orders can be cancelled. This order is '${order.status}'.`);
  }
  applyStatus(order, 'cancelled', userId);
  return order.save();
}

// Admin moves the order through its lifecycle.
async function updateStatus(orderId, newStatus, adminId) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  applyStatus(order, newStatus, adminId);
  return order.save();
}

module.exports = {
  TRANSITIONS, createFromCart, listForUser, listAll, getForUser, getById, cancelByUser, updateStatus,
};
