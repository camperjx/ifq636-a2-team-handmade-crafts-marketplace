const { validId } = require('../utils/orderValidation');
const { renderNotificationText } = require('./notificationTemplates');
class NotificationMessage {
  #orderId;
  #recipientId;
  #status;
  constructor(order, recipientId) {
    if (new.target === NotificationMessage) throw new TypeError('Use a concrete notification message.');
    if (!order || !validId(String(order._id)) || !validId(String(recipientId))) {
      throw new TypeError('Invalid notification identity.');
    }
    this.#orderId = String(order._id);
    this.#recipientId = String(recipientId);
    this.#status = order.status;
  }
  get type() { throw new TypeError('A message must define its type.'); }
  get eventKey() { throw new TypeError('A message must define its event key.'); }
  get status() { return this.#status; }
  get dedupeKey() { return `${this.#orderId}:${this.eventKey}`; }
  get text() { return renderNotificationText(this.type, this.status, this.#orderId); }
  // Polymorphic type/eventKey getters are resolved on the concrete subclass.
  toRecord() {
    return { dedupeKey: this.dedupeKey, recipientId: this.#recipientId,
      orderId: this.#orderId, type: this.type, status: this.status };
  }
}
module.exports = NotificationMessage;
