const createNotification = require('../notifications/createNotification');
const { toNotificationDto } = require('../utils/notificationDto'); 
class NotificationService {
  #adapter;
  #factory;
  #dispose = null;
  constructor({ adapter, factory = createNotification }) {
    this.#adapter = adapter;
    this.#factory = factory;
  }
  register(events) {
    if (this.#dispose) return this.#dispose;
    const stops = ['order.created', 'order.status_changed'].map(type =>
      events.subscribe(type, ({ order }) => this.notify(type, order)));
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      for (const stop of stops) stop();
      if (this.#dispose === dispose) this.#dispose = null;
    };
    this.#dispose = dispose;
    return dispose;
  }
  async notify(type, order) { return this.#adapter.save(this.#factory(type, order)); }
// returns signed-in users notificaiton by date, as DTOs. //
  async listMine(userId) {
    const records = await this.#adapter.findForRecipient(userId);
    return records.map(toNotificationDto);
  }
  // returns null when notification is missing or not user. Marks as read first time only. //
  async markRead(userId, id) {
    const record = await this.#adapter.markReadIfUnread(id, userId, new Date());
    return record ? toNotificationDto(record) : null;
  }
}
module.exports = NotificationService;
