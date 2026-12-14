const NewOrderNotification = require('./NewOrderNotification');
const OrderStatusNotification = require('./OrderStatusNotification');
// Simple Factory: select the concrete message without a creator hierarchy.
function createNotification(type, order) {
  if (type === 'order.created') return new NewOrderNotification(order);
  if (type === 'order.status_changed') return new OrderStatusNotification(order);
  throw new TypeError('Unsupported Order event.');
}
module.exports = createNotification;
