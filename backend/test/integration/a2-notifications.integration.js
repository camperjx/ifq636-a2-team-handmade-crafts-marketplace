const { expect } = require('chai');
const { notificationFixtures, db, Order, Notification } = require('../helpers/notificationFixtures');
const { orderEvents } = require('../../events/OrderEvents');
(db.enabled ? describe : describe.skip)('TC-F04 stored Seller notification and deduplication', function () {
  this.timeout(30000); const h = notificationFixtures();
  before(h.setup); after(h.cleanup);
  it('stores one Seller message and does not notify unrelated accounts', async function () {
    const res = await h.create(); expect(res.status).to.equal(201);
    const order = await Order.findById(res.body.order.id).lean();
    const rows = await Notification.find({ orderId:order._id }).lean();
    expect(rows).to.have.length(1); expect(String(rows[0].recipientId)).to.equal(h.users.sellerA.id);
    expect(rows[0].dedupeKey).to.equal(`${order._id}:created`);
    expect(await Notification.countDocuments({ recipientId:h.users.buyerA.id })).to.equal(0);
    expect(await Notification.countDocuments({ recipientId:h.users.sellerB.id })).to.equal(0);
    await orderEvents.publish('order.created', { order });
    await orderEvents.publish('order.created', { order });
    expect(await Notification.countDocuments({ orderId:order._id })).to.equal(1);
  });
});
