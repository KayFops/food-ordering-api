const { Joi, objectId } = require('./common');

const MAX_QTY = 50;

const addItem = Joi.object({
  foodId: objectId.required(),
  quantity: Joi.number().integer().min(1).max(MAX_QTY).default(1),
});

const updateItem = Joi.object({
  quantity: Joi.number().integer().min(1).max(MAX_QTY).required(),
});

const foodIdParam = Joi.object({ foodId: objectId.required() });

module.exports = { addItem, updateItem, foodIdParam, MAX_QTY };
