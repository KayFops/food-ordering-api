const router = require('express').Router();
const controller = require('../controllers/catalog.controller');
const validate = require('../middleware/validate');
const { idParam } = require('../validations/common');
const schemas = require('../validations/catalog.validation');

router.get('/', validate(schemas.listFoods, 'query'), controller.listFoods);
router.get('/:id', validate(idParam, 'params'), controller.getFood);

module.exports = router;
