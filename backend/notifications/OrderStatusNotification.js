const NotificationMessage = require('./NotificationMessage');
class OrderStatusNotification extends NotificationMessage {
  constructor(order) {
    super(order, order?.buyerId);
    if (!['accepted', 'rejected', 'completed'].includes(order.status)) {
      throw new TypeError('Unsupported notification status.');
    }
  }
  get type() { return 'order.status_changed'; }
  get eventKey() { return this.status; }
}
module.exports = OrderStatusNotification;
