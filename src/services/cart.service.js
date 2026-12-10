const Cart = require('../models/Cart');
const Food = require('../models/Food');
const ApiError = require('../utils/ApiError');
const { MAX_QTY } = require('../validations/cart.validation');

// Finds the user's cart, creating an empty one the first time.
async function getOrCreateCart(userId) {
  return (await Cart.findOne({ user: userId }))
    || Cart.create({ user: userId, items: [] });
}

// Shapes the cart for the client: current prices, line subtotals, a
// total, and a flag for any meal that has become unavailable.
async function formatCart(cart) {
  await cart.populate('items.food', 'name price imageUrl isAvailable');
  let total = 0;
  const items = cart.items
    .filter((item) => item.food) // meal was deleted by admin
    .map((item) => {
      const subtotal = Math.round(item.food.price * item.quantity * 100) / 100;
      if (item.food.isAvailable) total += subtotal;
      return {
        food: item.food,
        quantity: item.quantity,
        subtotal,
        available: item.food.isAvailable,
      };
    });
  return {
    id: cart._id,
    items,
    totalItems: items.reduce((n, i) => n + i.quantity, 0),
    totalAmount: Math.round(total * 100) / 100,
    updatedAt: cart.updatedAt,
  };
}

async function getCart(userId) {
  return formatCart(await getOrCreateCart(userId));
}

async function addItem(userId, { foodId, quantity }) {
  const food = await Food.findById(foodId);
  if (!food) throw ApiError.notFound('Meal not found');
  if (!food.isAvailable) throw ApiError.badRequest(`${food.name} is currently unavailable`);

  const cart = await getOrCreateCart(userId);
  const existing = cart.items.find((i) => i.food.equals(foodId));

  // Adding a meal that is already in the cart increases its quantity.
  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > MAX_QTY) {
    throw ApiError.badRequest(`You can order at most ${MAX_QTY} of a single meal`);
  }
  if (existing) existing.quantity = newQty;
  else cart.items.push({ food: foodId, quantity });

  await cart.save();
  return formatCart(cart);
}

async function updateItem(userId, foodId, quantity) {
  const cart = await getOrCreateCart(userId);
  const item = cart.items.find((i) => i.food.equals(foodId));
  if (!item) throw ApiError.notFound('This meal is not in your cart');
  item.quantity = quantity;
  await cart.save();
  return formatCart(cart);
}

async function removeItem(userId, foodId) {
  const cart = await getOrCreateCart(userId);
  const before = cart.items.length;
  cart.items = cart.items.filter((i) => !i.food.equals(foodId));
  if (cart.items.length === before) throw ApiError.notFound('This meal is not in your cart');
  await cart.save();
  return formatCart(cart);
}

async function clear(userId) {
  await Cart.updateOne({ user: userId }, { $set: { items: [] } }, { upsert: true });
}

module.exports = { getCart, addItem, updateItem, removeItem, clear };
