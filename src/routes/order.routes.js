const router = require('express').Router();
const controller = require('../controllers/order.controller');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { idParam } = require('../validations/common');
const schemas = require('../validations/order.validation');

router.use(protect, authorize('customer'));

router.post('/', validate(schemas.createOrder), controller.placeOrder);
router.get('/', validate(schemas.listOrders, 'query'), controller.myOrders);
router.get('/:id', validate(idParam, 'params'), controller.myOrder);
router.patch('/:id/cancel', validate(idParam, 'params'), controller.cancelOrder);

module.exports = router;
