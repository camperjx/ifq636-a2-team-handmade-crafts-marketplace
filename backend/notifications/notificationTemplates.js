const { validId } = require('../utils/orderValidation');
const STATUS_TITLES = Object.freeze({
  accepted: 'Your request was accepted',
  rejected: 'Your request was rejected',
  completed: 'Your request was completed',
});
function orderRef(orderId) {
  if (!validId(String(orderId))) throw new TypeError('Invalid notification Order ID.');
  return '…' + String(orderId).slice(-6);
}
function renderNotificationText(type, status, orderId) {
  const reference = orderRef(orderId);
  if (type === 'order.created' && status === 'pending') {
    return { title: 'New order request', message: `Request ${reference} is waiting for your review.` };
  }
  if (type === 'order.status_changed' && Object.hasOwn(STATUS_TITLES, status)) {
    return { title: STATUS_TITLES[status], message: `Request ${reference} is now ${status}.` };
  }
  throw new TypeError('Unsupported notification type or status.');
}
module.exports = { orderRef, renderNotificationText };
