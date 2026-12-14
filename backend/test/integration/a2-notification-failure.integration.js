const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const { notificationFixtures, db, Order, Notification } = require('../helpers/notificationFixtures');

// Enable this test separately because it modifies database validation.
// Never run it on a deployed database.

const enabled = db.enabled && process.env.RUN_A2_VALIDATOR_TESTS === '1';
(enabled ? describe : describe.skip)('TC-N02 actual notification storage failure', function () {
  this.timeout(30000); const h = notificationFixtures(); let original;
  before(async function () {
    await h.setup();
    original = (await mongoose.connection.db.listCollections({ name:Notification.collection.name }).next())?.options?.validator || {};
  });
  after(async function () {
    try {
      if (original !== undefined && mongoose.connection.readyState === 1) await mongoose.connection.db.command({ collMod:Notification.collection.name, validator:original });
    } finally { sinon.restore(); await h.cleanup(); }
  });
  it('commits the Order, logs safely and does not backfill the lost message', async function () {
    let first; const log = sinon.stub(console, 'error');
    try {
      await mongoose.connection.db.command({ collMod:Notification.collection.name, validator:{ $expr:false }, validationLevel:'strict', validationAction:'error' });
      first = await h.create(); expect(first.status).to.equal(201);
      expect(await Order.countDocuments({ _id:first.body.order.id })).to.equal(1);
      expect(await Notification.countDocuments({ orderId:first.body.order.id })).to.equal(0);
      sinon.assert.calledOnce(log);
      const diagnostic = JSON.parse(log.firstCall.args[0]);
      expect(Object.keys(diagnostic)).to.have.members(['code','event','orderId','reason']);
      expect(diagnostic.code).to.equal('NOTIFICATION_WRITE_FAILED');
      expect(diagnostic.orderId).to.equal(first.body.order.id);
      for (const secret of [h.users.buyerA.token, 'buyerA', 'sellerA', '@a2.test']) expect(log.firstCall.args[0]).not.to.include(secret);
    } finally {
      await mongoose.connection.db.command({ collMod:Notification.collection.name, validator:original });
      log.restore();
    }
    const recovered = await h.create(); expect(recovered.status).to.equal(201);
    expect(await Notification.countDocuments({ orderId:recovered.body.order.id })).to.equal(1);
    expect(await Notification.countDocuments({ orderId:first.body.order.id })).to.equal(0);
  });
  it('does not write notifications for denied or invalid requests', async function () {
    const before = await Notification.countDocuments({});
    expect((await h.call('post','/api/orders',null,{ productId:String(h.product._id),quantity:1 })).status).to.equal(401);
    expect((await h.create('sellerA')).status).to.equal(403);
    expect((await h.call('post','/api/orders','buyerA',{ productId:String(h.product._id),quantity:0 })).status).to.equal(400);
    expect(await Notification.countDocuments({})).to.equal(before);
  });
});
