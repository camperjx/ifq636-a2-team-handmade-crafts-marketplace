const Notification = require('../models/Notification');
class MongoNotificationAdapter {
  #model;
  constructor(model = Notification) { this.#model = model; }
  async save(message) {
    try {
      await this.#model.create(message.toRecord());
      return { stored: true, duplicate: false };
    } catch (error) {
      if (error?.code === 11000 && error.keyPattern?.dedupeKey) return { stored: false, duplicate: true };
      throw error;
    }
  }
}
module.exports = MongoNotificationAdapter;
