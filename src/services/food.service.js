const mongoose = require('mongoose');
const Food = require('../models/Food');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, buildMeta } = require('../utils/pagination');

const SORTS = {
  price: { price: 1 },
  '-price': { price: -1 },
  name: { name: 1 },
  '-name': { name: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
};

// ?category= accepts either a category id or a category name.
async function resolveCategoryFilter(value) {
  if (mongoose.isValidObjectId(value)) return value;
  const category = await Category.findOne({ name: new RegExp(`^${escapeRegex(value)}$`, 'i') });
  return category ? category._id : null;
}

// Lists meals with search, filters, sorting and pagination.
// Customers only see available meals; admins can see everything.
async function list(query, { adminView = false } = {}) {
  const filter = {};

  if (!adminView) filter.isAvailable = true;
  else if (query.available !== undefined) filter.isAvailable = query.available;

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }

  if (query.category) {
    const categoryId = await resolveCategoryFilter(query.category);
    if (!categoryId) return { foods: [], meta: buildMeta(getPagination(query), 0) };
    filter.category = categoryId;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }

  const pagination = getPagination(query);
  const [foods, total] = await Promise.all([
    Food.find(filter)
      .populate('category', 'name')
      .sort(SORTS[query.sort] || SORTS.newest)
      .skip(pagination.skip)
      .limit(pagination.limit),
    Food.countDocuments(filter),
  ]);

  return { foods, meta: buildMeta(pagination, total) };
}

async function getById(id) {
  const food = await Food.findById(id).populate('category', 'name');
  if (!food) throw ApiError.notFound('Meal not found');
  return food;
}

async function ensureCategoryExists(categoryId) {
  if (!(await Category.exists({ _id: categoryId }))) {
    throw ApiError.badRequest('Category does not exist');
  }
}

async function create(data) {
  await ensureCategoryExists(data.category);
  const food = await Food.create(data);
  return food.populate('category', 'name');
}

async function update(id, data) {
  if (data.category) await ensureCategoryExists(data.category);
  const food = await Food.findByIdAndUpdate(id, data, { new: true, runValidators: true })
    .populate('category', 'name');
  if (!food) throw ApiError.notFound('Meal not found');
  return food;
}

// Past orders keep their own copy of name and price, so deleting a meal
// never changes order history.
async function remove(id) {
  const food = await Food.findByIdAndDelete(id);
  if (!food) throw ApiError.notFound('Meal not found');
}

module.exports = { list, getById, create, update, remove };
