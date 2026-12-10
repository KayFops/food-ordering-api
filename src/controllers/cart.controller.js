const cartService = require('../services/cart.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  sendSuccess(res, { message: 'Cart retrieved', data: cart });
});

const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.user._id, req.body);
  sendSuccess(res, { message: 'Meal added to cart', data: cart });
});

const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.user._id, req.params.foodId, req.body.quantity);
  sendSuccess(res, { message: 'Cart updated', data: cart });
});

const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.foodId);
  sendSuccess(res, { message: 'Meal removed from cart', data: cart });
});

const clearCart = asyncHandler(async (req, res) => {
  await cartService.clear(req.user._id);
  sendSuccess(res, { message: 'Cart cleared' });
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
