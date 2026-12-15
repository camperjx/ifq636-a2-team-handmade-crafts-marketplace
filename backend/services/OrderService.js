const Order = require('../models/Order');
const Product = require('../models/Product');
const { positiveMoney, canTransition, validateOrderStatus } = require('../utils/orderValidation');
const { orderEvents } = require('../events/OrderEvents');
const SAFE_ERROR_NAMES = new Set(['Error', 'ValidationError', 'MongoServerError', 'MongoNetworkError', 'MongooseError']);

const owns = (user, order) => user.role === 'seller' && String(user._id) === String(order.sellerId);
function statusFailure(kind, errors) {
  if (kind === 'missing') return { error: { status:404, code:'ORDER_NOT_FOUND', message:'This request was not found.' } };
  if (kind === 'forbidden') return { error: { status:403, code:'FORBIDDEN', message:'You do not have access to this request.' } };
  if (kind === 'invalid') return { error: { status:400, code:'VALIDATION_ERROR', message:'Please check the highlighted fields.', errors } };
  return { error: { status:409, code:'ORDER_STATE_CONFLICT', message:'This request changed or the action is not allowed. Reload the latest request.' } };
}
class OrderService {
  #orders;
  #products;
  #events;
  #logger;
  constructor({ orderModel = Order, productModel = Product, events = orderEvents, logger = console } = {}) {
    this.#orders = orderModel;
    this.#products = productModel;
    this.#events = events;
    this.#logger = logger;
  }
  async createOrder(buyerId, values) {
    const product = await this.#products.findById(values.productId).lean();
    if (!product) return { error: { status: 404, code: 'PRODUCT_NOT_FOUND', message: 'This product is not available.' } };
    if (product.status !== 'active') return { error: { status: 409, code: 'PRODUCT_STATE_CONFLICT', message: 'This product is archived and cannot receive new requests.' } };
    const totalCents = product.priceCents * values.quantity;
    if (!positiveMoney(product.priceCents) || !positiveMoney(totalCents)) {
      return { error: { status: 400, code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields.', errors: { quantity: 'This quantity produces an unsupported total.' } } };
    }
    const order = await this.#orders.create({ buyerId, sellerId: product.sellerId, productId: product._id,
      productTitle: product.title, unitPriceCents: product.priceCents, quantity: values.quantity, totalCents, status: 'pending' });
    await this.#publishAfterCommit('order.created', order);
    return { order };
  }

  async updateStatus(seller, orderId, body) {
    // A1 order of checks: existence, ownership, body, expected state, CAS.
    const order = await this.#orders.findById(orderId).lean();
    if (!order) return statusFailure('missing');
    if (!owns(seller, order)) return statusFailure('forbidden');
    const checked = validateOrderStatus(body);
    if (!checked.ok) return statusFailure('invalid', checked.errors);
    const { status, expectedStatus } = checked.values;
    if (order.status !== expectedStatus || !canTransition(expectedStatus, status)) return statusFailure('conflict');
    const updated = await this.#orders.findOneAndUpdate(
      { _id:orderId, sellerId:seller._id, status:expectedStatus },
      { $set:{ status } }, { new:true, runValidators:true }
    ).lean();
    if (updated) {
      await this.#publishAfterCommit('order.status_changed', updated);
      return { order:updated };
    }
    // A losing CAS never publishes, even if the later read sees a new status.
    const current = await this.#orders.findById(orderId).lean();
    if (!current) return statusFailure('missing');
    if (!owns(seller, current)) return statusFailure('forbidden');
    return statusFailure('conflict');
  }
  async #publishAfterCommit(event, order) {
    try { await this.#events.publish(event, { order }); }
    catch (error) {
      // Never expose raw messages, stack traces or arbitrary error-name strings.
      const reason = typeof error?.code === 'number' ? error.code : SAFE_ERROR_NAMES.has(error?.name) ? error.name : 'Error';
      try { this.#logger.error(JSON.stringify({ code: 'NOTIFICATION_WRITE_FAILED', event, orderId: String(order._id), reason })); }
      catch { /* A diagnostic failure must not turn a committed Order into a failed request. */ }
    }
  }
}
module.exports = OrderService;
