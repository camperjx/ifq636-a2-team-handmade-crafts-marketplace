const mongoose = require('mongoose');

const reference = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, required: true, immutable: true });

const savedProductSchema = new mongoose.Schema({
  userId: reference('User'),
  productId: reference('Product'),
}, { timestamps: { createdAt: true, updatedAt: false } });

// One relationship per Buyer and Product; the list reads newest saves first.
savedProductSchema.index({ userId: 1, productId: 1 }, { unique: true });
savedProductSchema.index({ userId: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model('SavedProduct', savedProductSchema);
