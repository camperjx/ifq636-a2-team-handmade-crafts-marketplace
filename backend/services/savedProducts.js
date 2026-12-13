// Function module (not counted as an OOP class). Holds model objects so tests can stub them.
const SavedProduct = require('../models/SavedProduct');
const Product = require('../models/Product');

const toItem = relation => ({ productId: String(relation.productId), savedAt: relation.createdAt });
const isSaveDuplicate = error => error?.code === 11000 && Boolean(error.keyPattern?.userId && error.keyPattern?.productId);

async function saveForBuyer(userId, productId) {
  const existing = await SavedProduct.findOne({ userId, productId }).lean();
  if (existing) return { created: false, item: toItem(existing) };
  const product = await Product.findById(productId).lean();
  if (!product || product.status !== 'active') return { notFound: true };
  try {
    const relation = await SavedProduct.create({ userId, productId });
    return { created: true, item: toItem(relation) };
  } catch (error) {
    if (!isSaveDuplicate(error)) throw error;
    const winner = await SavedProduct.findOne({ userId, productId }).lean();
    if (!winner) throw error;
    return { created: false, item: toItem(winner) };
  }
}

async function removeForBuyer(userId, productId) {
  await SavedProduct.deleteOne({ userId, productId });
}

module.exports = { saveForBuyer, removeForBuyer };
