const Order = require('../models/Order');
const Product = require('../models/Product');
const { positiveMoney } = require('../utils/orderValidation');
const { orderEvents } = require('../events/OrderEvents');
const SAFE_ERROR_NAMES = new Set(['Error', 'ValidationError', 'MongoServerError', 'MongoNetworkError', 'MongooseError']);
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
