const { notificationService } = require('../bootstrap/registerNotifications');


// list notifications //
async function listMyNotifications(req, res, next) {
    try {
        const notifications = await notificationService.listMine(req.user._id);
        return res.json({ notifications });
    } catch (error) { return next(error); }
}
// marks notification as read; or returns error //
async function markNotificationRead(req, res, next) {
    try {
        const notification = await notificationService.markRead(req.user._id, req.params.id);
        // one 404 error for missing or other user's notification //
        if (!notification) return res.status(404).json({ code: 'NOTIFICATION_NOT_FOUND',  message: 'This notification was not found.' });
        return res.json({ notification });

    } catch (error) { return next(error); }
}

module.exports = { listMyNotifications, markNotificationRead };