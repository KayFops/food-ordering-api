const router = require('express').Router();
const catalog = require('../controllers/catalog.controller');
const orders = require('../controllers/order.controller');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { idParam } = require('../validations/common');
const catalogSchemas = require('../validations/catalog.validation');
const orderSchemas = require('../validations/order.validation');

// Every admin route: must be logged in AND have the admin role.
router.use(protect, authorize('admin'));

// Categories
router.post('/categories', validate(catalogSchemas.createCategory), catalog.createCategory);
router.put('/categories/:id', validate(idParam, 'params'), validate(catalogSchemas.updateCategory), catalog.updateCategory);
router.delete('/categories/:id', validate(idParam, 'params'), catalog.deleteCategory);

// Meals
router.get('/foods', validate(catalogSchemas.listFoods, 'query'), catalog.adminListFoods);
router.post('/foods', validate(catalogSchemas.createFood), catalog.createFood);
router.put('/foods/:id', validate(idParam, 'params'), validate(catalogSchemas.updateFood), catalog.updateFood);
router.delete('/foods/:id', validate(idParam, 'params'), catalog.deleteFood);

// Orders
router.get('/orders', validate(orderSchemas.listOrders, 'query'), orders.allOrders);
router.get('/orders/:id', validate(idParam, 'params'), orders.anyOrder);
router.patch('/orders/:id/status', validate(idParam, 'params'), validate(orderSchemas.updateStatus), orders.updateStatus);

module.exports = router;
