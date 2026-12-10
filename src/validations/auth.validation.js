const { Joi } = require('./common');

// At least 8 chars, with an upper-case letter, a lower-case letter and a number.
const password = Joi.string()
  .min(8)
  .max(64)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
  .messages({
    'string.pattern.base': 'password must contain at least one uppercase letter, one lowercase letter and one number',
  });

const register = Joi.object({
  name: Joi.string().trim().min(2).max(60).required(),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: password.required(),
  phone: Joi.string().trim().pattern(/^\+?[0-9]{7,15}$/).messages({
    'string.pattern.base': 'phone must be 7-15 digits, optionally starting with +',
  }),
  address: Joi.string().trim().max(200),
});

const login = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
});

module.exports = { register, login };
