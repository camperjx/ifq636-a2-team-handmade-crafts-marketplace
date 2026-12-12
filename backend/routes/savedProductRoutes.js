const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { requireObjectIdParam, requireEmptyBody, rejectQuery, noStore } = require('../middleware/requestValidation');
const { saveProduct, removeSavedProduct, listSavedProducts } = require('../controllers/savedProductController');

const productIdParam = requireObjectIdParam('productId', 'INVALID_PRODUCT_ID');

// Chain: authenticate → Buyer role → no-store → no query → path ID → empty body → controller.
router.use(protect, authorize('buyer'), noStore);
router.get('/', rejectQuery, listSavedProducts);
router.put('/:productId', rejectQuery, productIdParam, requireEmptyBody, saveProduct);
router.delete('/:productId', rejectQuery, productIdParam, requireEmptyBody, removeSavedProduct);

module.exports = router;
