const NotificationMessage = require('./NotificationMessage');
class NewOrderNotification extends NotificationMessage {
  constructor(order) {
    super(order, order?.sellerId);
    if (order.status !== 'pending') throw new TypeError('A new request must be pending.');
  }
  get type() { return 'order.created'; }
  get eventKey() { return 'created'; }
}
module.exports = NewOrderNotification;
