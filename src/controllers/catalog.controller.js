const categoryService = require('../services/category.service');
const foodService = require('../services/food.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

// ---- Categories ----
const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.list();
  sendSuccess(res, { message: 'Categories retrieved', data: categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.create(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Category created successfully', data: category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body);
  sendSuccess(res, { message: 'Category updated successfully', data: category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.remove(req.params.id);
  sendSuccess(res, { message: 'Category deleted successfully' });
});

// ---- Foods ----
const listFoods = asyncHandler(async (req, res) => {
  const { foods, meta } = await foodService.list(req.query);
  sendSuccess(res, { message: 'Meals retrieved', data: foods, meta });
});

const adminListFoods = asyncHandler(async (req, res) => {
  const { foods, meta } = await foodService.list(req.query, { adminView: true });
  sendSuccess(res, { message: 'Meals retrieved', data: foods, meta });
});

const getFood = asyncHandler(async (req, res) => {
  const food = await foodService.getById(req.params.id);
  sendSuccess(res, { message: 'Meal retrieved', data: food });
});

const createFood = asyncHandler(async (req, res) => {
  const food = await foodService.create(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Meal created successfully', data: food });
});

const updateFood = asyncHandler(async (req, res) => {
  const food = await foodService.update(req.params.id, req.body);
  sendSuccess(res, { message: 'Meal updated successfully', data: food });
});

const deleteFood = asyncHandler(async (req, res) => {
  await foodService.remove(req.params.id);
  sendSuccess(res, { message: 'Meal deleted successfully' });
});

module.exports = {
  listCategories, createCategory, updateCategory, deleteCategory,
  listFoods, adminListFoods, getFood, createFood, updateFood, deleteFood,
};
