const mongoose = require('mongoose');
const reference = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, required: true, immutable: true });
const schema = new mongoose.Schema({
  dedupeKey: { type: String, required: true, unique: true, immutable: true, maxlength: 64 },
  recipientId: reference('User'),
  orderId: reference('Order'),
  type: { type: String, enum: ['order.created', 'order.status_changed'], required: true, immutable: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'completed'], required: true, immutable: true },
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
schema.pre('validate', function () {
  const event = this.type === 'order.created' ? 'created' : this.status;
  const valid = (this.type === 'order.created' && this.status === 'pending') ||
    (this.type === 'order.status_changed' && ['accepted', 'rejected', 'completed'].includes(this.status));
  if (!valid) this.invalidate('status', 'Notification type and status do not match.');
  if (this.orderId && this.dedupeKey !== `${this.orderId}:${event}`) {
    this.invalidate('dedupeKey', 'Notification key does not match the Order event.');
  }
});
schema.index({ recipientId: 1, createdAt: -1, _id: -1 });
module.exports = mongoose.model('Notification', schema);
