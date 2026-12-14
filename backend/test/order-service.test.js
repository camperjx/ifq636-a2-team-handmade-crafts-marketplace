const { expect } = require('chai');
const sinon = require('sinon');
const OrderService = require('../services/OrderService');
const lean = value => ({ lean: async () => value });
const product = { _id: 'c'.repeat(24), sellerId: 'b'.repeat(24), title: 'Private title', priceCents: 2500, status: 'active' };
const order = { _id: 'd'.repeat(24), buyerId: 'a'.repeat(24), sellerId: product.sellerId, status: 'pending' };
describe('TC-F04 Order Facade creation boundary', function () {
  let orders, products, events, logger, service;
  beforeEach(function () {
    orders = { create: sinon.stub().resolves(order) }; products = { findById: sinon.stub().returns(lean(product)) };
    events = { publish: sinon.stub().resolves() }; logger = { error: sinon.spy() };
    service = new OrderService({ orderModel: orders, productModel: products, events, logger });
  });
  it('commits before publishing the committed Order', async function () {
    expect(await service.createOrder(order.buyerId, { productId: product._id, quantity: 2 })).to.deep.equal({ order });
    sinon.assert.callOrder(orders.create, events.publish);
    sinon.assert.calledWithExactly(events.publish, 'order.created', { order });
    expect(orders.create.firstCall.args[0]).to.include({ unitPriceCents: 2500, totalCents: 5000, productTitle: product.title });
  });
  for (const [label, value, status] of [['missing', null, 404], ['archived', { ...product, status: 'archived' }, 409], ['unsupported total', { ...product, priceCents: Number.MAX_SAFE_INTEGER }, 400]]) {
    it('does not write or publish for '+label, async function () {
      products.findById.returns(lean(value));
      expect((await service.createOrder(order.buyerId, { productId: product._id, quantity: 2 })).error.status).to.equal(status);
      sinon.assert.notCalled(orders.create); sinon.assert.notCalled(events.publish);
    });
  }
  it('keeps a failed Order write as a failure without publishing', async function () {
    const failure = new Error('database'); orders.create.rejects(failure);
    let caught; try { await service.createOrder(order.buyerId, { productId: product._id, quantity: 1 }); } catch (e) { caught = e; }
    expect(caught).to.equal(failure); sinon.assert.notCalled(events.publish);
  });
  it('keeps committed success and logs only bounded diagnostics after notification failure', async function () {
    events.publish.rejects(Object.assign(new Error('email token and connection string'), { name: 'unsafe token' }));
    expect((await service.createOrder(order.buyerId, { productId: product._id, quantity: 1 })).order).to.equal(order);
    sinon.assert.calledOnce(logger.error);
    expect(JSON.parse(logger.error.firstCall.args[0])).to.deep.equal({ code: 'NOTIFICATION_WRITE_FAILED', event: 'order.created', orderId: order._id, reason: 'Error' });
    logger.error = () => { throw new Error('log unavailable'); };
    expect((await service.createOrder(order.buyerId, { productId: product._id, quantity: 1 })).order).to.equal(order);
  });
});
