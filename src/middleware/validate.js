const ApiError = require('../utils/ApiError');

// validate(schema, 'body' | 'query' | 'params')
// Runs a Joi schema against part of the request. On success the cleaned,
// type-converted value replaces the original; on failure we return 400
// with a list of every invalid field.
const validate = (schema, source = 'body') => (req, res, next) => {
  const { value, error } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const errors = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/"/g, ''),
    }));
    return next(ApiError.badRequest('Validation failed', errors));
  }

  // req.query is a getter in Express, so copy values onto it instead of reassigning.
  if (source === 'query') {
    Object.keys(req.query).forEach((k) => delete req.query[k]);
    Object.assign(req.query, value);
  } else {
    req[source] = value;
  }
  return next();
};

module.exports = validate;
