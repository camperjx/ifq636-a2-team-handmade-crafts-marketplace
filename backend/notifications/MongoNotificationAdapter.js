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
  // On read side: every query is filtered by recipient //
  findForRecipient(recipientId) {
    return this.#model.find({ recipientId }).sort({ createdAt: -1, _id: -1 }).lean();
  }
  // First write works : readAt is only set while still null //
  async markReadIfUnread(id, recipientId, now) {
    const updated = await this.#model.findOneAndUpdate(
      { _id: id, recipientId, readAt: null }, { $set: {readAt: now } }, { new: true }
    ).lean();
    return updated || this.#model.findOne({ _id: id, recipientId }).lean();
  }
}
module.exports = MongoNotificationAdapter;
