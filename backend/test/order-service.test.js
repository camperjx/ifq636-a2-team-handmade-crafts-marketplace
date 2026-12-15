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

describe('TC-F05 Order Facade conditional transitions', function () {
  let orders, events, service, logger;
  const seller = { _id:order.sellerId, role:'seller' };
  beforeEach(function () {
    orders = { findById:sinon.stub().returns(lean(order)), findOneAndUpdate:sinon.stub() };
    events = { publish:sinon.stub().resolves() }; logger = { error:sinon.spy() };
    service = new OrderService({ orderModel:orders, events, logger });
  });
  for (const [from,to] of [['pending','accepted'],['pending','rejected'],['accepted','completed']]) {
    it('notifies only after '+from+' to '+to+' commits', async function () {
      orders.findById.returns(lean({ ...order,status:from }));
      const updated = { ...order,status:to }; orders.findOneAndUpdate.returns(lean(updated));
      expect((await service.updateStatus(seller,order._id,{ status:to,expectedStatus:from })).order).to.equal(updated);
      expect(orders.findOneAndUpdate.firstCall.args).to.deep.equal([{ _id:order._id,sellerId:seller._id,status:from },{ $set:{ status:to } },{ new:true,runValidators:true }]);
      sinon.assert.callOrder(orders.findOneAndUpdate,events.publish);
      sinon.assert.calledWithExactly(events.publish,'order.status_changed',{ order:updated });
    });
  }
  it('preserves existence/ownership/body/state validation order', async function () {
    orders.findById.returns(lean(null)); expect((await service.updateStatus(seller,order._id,{})).error.status).to.equal(404);
    orders.findById.returns(lean(order));
    expect((await service.updateStatus({ _id:'e'.repeat(24),role:'seller' },order._id,{})).error.status).to.equal(403);
    expect((await service.updateStatus(seller,order._id,{})).error.status).to.equal(400);
    expect((await service.updateStatus(seller,order._id,{ status:'completed',expectedStatus:'pending' })).error.status).to.equal(409);
    expect((await service.updateStatus(seller,order._id,{ status:'completed',expectedStatus:'accepted' })).error.status).to.equal(409);
    sinon.assert.notCalled(orders.findOneAndUpdate); sinon.assert.notCalled(events.publish);
  });
  for (const [label,current,status] of [['missing',null,404],['other owner',{ ...order,sellerId:'e'.repeat(24) },403],['stale',{ ...order,status:'rejected' },409]]) {
    it('does not publish when the CAS loses and re-read is '+label,async function () {
      orders.findById.onFirstCall().returns(lean(order)); orders.findById.onSecondCall().returns(lean(current));
      orders.findOneAndUpdate.returns(lean(null));
      expect((await service.updateStatus(seller,order._id,{ status:'accepted',expectedStatus:'pending' })).error.status).to.equal(status);
      sinon.assert.notCalled(events.publish);
    });
  }
  it('keeps an update successful if notification publishing fails',async function () {
    const updated={ ...order,status:'accepted' };orders.findOneAndUpdate.returns(lean(updated));events.publish.rejects(new Error('offline'));
    expect((await service.updateStatus(seller,order._id,{ status:'accepted',expectedStatus:'pending' })).order).to.equal(updated);
    sinon.assert.calledOnce(logger.error);
  });
  it('propagates a failed database CAS without publishing',async function () {
    const failure=new Error('db');orders.findOneAndUpdate.returns({ lean:async()=>{throw failure;} });
    let caught;try{await service.updateStatus(seller,order._id,{ status:'accepted',expectedStatus:'pending' });}catch(e){caught=e;}
    expect(caught).to.equal(failure);sinon.assert.notCalled(events.publish);
  });
});
