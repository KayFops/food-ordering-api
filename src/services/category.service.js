const Category = require('../models/Category');
const Food = require('../models/Food');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');

const list = () => Category.find().sort({ name: 1 });

async function create(data) {
  const exists = await Category.exists({ name: new RegExp(`^${escapeRegex(data.name)}$`, 'i') });
  if (exists) throw ApiError.conflict('A category with this name already exists');
  return Category.create(data);
}

async function update(id, data) {
  const category = await Category.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

async function remove(id) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');

  // Business rule: don't orphan meals.
  const mealCount = await Food.countDocuments({ category: id });
  if (mealCount > 0) {
    throw ApiError.conflict(`Cannot delete category: ${mealCount} meal(s) still belong to it`);
  }
  await category.deleteOne();
}

module.exports = { list, create, update, remove };
