const Joi = require('joi');

// A 24-character hex MongoDB ObjectId.
const objectId = Joi.string().hex().length(24).messages({
  'string.hex': '{{#label}} must be a valid ID',
  'string.length': '{{#label}} must be a valid ID',
});

const idParam = Joi.object({ id: objectId.required() });

const paginationQuery = {
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(50),
};

module.exports = { Joi, objectId, idParam, paginationQuery };
