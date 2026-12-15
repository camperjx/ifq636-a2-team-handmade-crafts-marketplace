// Takes record notification from the DB and returns allowed fields back to the browser //

const { renderNotificationText } = require('../notifications/notificationTemplates');

function toNotificationDto(record) {
    const { title, message } = renderNotificationText(record.type, record.status, record.orderId);
    return {
        id: String(record._id),
        orderId: String(record.orderId),
        type: record.type,
        status: record.status,
        title,
        message,
        createdAt: record.createdAt,
        readAt: record.readAt || null,

    };
}

module.exports = {toNotificationDto}; // makes function available to NotificationService //