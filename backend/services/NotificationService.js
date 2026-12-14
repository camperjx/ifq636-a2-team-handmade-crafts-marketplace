const createNotification = require('../notifications/createNotification');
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
}
module.exports = NotificationService;
