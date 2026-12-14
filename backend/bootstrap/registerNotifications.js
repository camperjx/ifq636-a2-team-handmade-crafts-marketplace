const { orderEvents } = require('../events/OrderEvents');
const NotificationService = require('../services/NotificationService');
const MongoNotificationAdapter = require('../notifications/MongoNotificationAdapter');
// Construction is safe at import time. Subscription happens only on startup
// or explicit test setup, after models/indexes and the database are ready.
const notificationService = new NotificationService({ adapter: new MongoNotificationAdapter() });
function registerNotifications({ events = orderEvents, service = notificationService } = {}) {
  return service.register(events);
}
module.exports = { registerNotifications, notificationService };
