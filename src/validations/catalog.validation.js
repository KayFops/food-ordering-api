const { Joi, objectId, paginationQuery } = require('./common');

const createCategory = Joi.object({
  name: Joi.string().trim().min(2).max(50).required(),
  description: Joi.string().trim().max(300).allow(''),
});

const updateCategory = Joi.object({
  name: Joi.string().trim().min(2).max(50),
  description: Joi.string().trim().max(300).allow(''),
}).min(1).messages({ 'object.min': 'Provide at least one field to update' });

const createFood = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().trim().max(500).allow(''),
  price: Joi.number().positive().precision(2).max(1000000).required(),
  category: objectId.required(),
  imageUrl: Joi.string().trim().uri(),
  isAvailable: Joi.boolean(),
});

const updateFood = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  description: Joi.string().trim().max(500).allow(''),
  price: Joi.number().positive().precision(2).max(1000000),
  category: objectId,
  imageUrl: Joi.string().trim().uri(),
  isAvailable: Joi.boolean(),
}).min(1).messages({ 'object.min': 'Provide at least one field to update' });

const listFoods = Joi.object({
  ...paginationQuery,
  search: Joi.string().trim().max(100),
  category: Joi.string().trim().max(50), // category id or name
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0).when('minPrice', {
    is: Joi.exist(),
    then: Joi.number().min(Joi.ref('minPrice')),
  }),
  sort: Joi.string().valid('price', '-price', 'name', '-name', 'newest', 'oldest'),
  available: Joi.boolean(), // admin listing only
});

module.exports = { createCategory, updateCategory, createFood, updateFood, listFoods };
