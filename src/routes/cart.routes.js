const router = require('express').Router();
const controller = require('../controllers/cart.controller');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const schemas = require('../validations/cart.validation');

// Every cart route needs a logged-in customer.
router.use(protect, authorize('customer'));

router.get('/', controller.getCart);
router.delete('/', controller.clearCart);
router.post('/items', validate(schemas.addItem), controller.addItem);
router.patch('/items/:foodId', validate(schemas.foodIdParam, 'params'), validate(schemas.updateItem), controller.updateItem);
router.delete('/items/:foodId', validate(schemas.foodIdParam, 'params'), controller.removeItem);

module.exports = router;
