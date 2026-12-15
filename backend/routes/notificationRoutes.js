
// Sets request order and protection //
const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { requireObjectIdParam, requireEmptyBody, rejectQuery, noStore } = require('../middleware/requestValidation');
const { listMyNotifications, markNotificationRead } = require('../controllers/notificationController');

router.use(protect, authorize('buyer', 'seller'), noStore);
router.get('/', rejectQuery, listMyNotifications);
router.patch('/:id/read', rejectQuery, requireObjectIdParam('id', 'INVALID_NOTIFICATION_ID'), requireEmptyBody, markNotificationRead);

module.exports = router;