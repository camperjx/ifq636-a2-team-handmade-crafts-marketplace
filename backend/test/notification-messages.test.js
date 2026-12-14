const { expect } = require('chai');
const NotificationMessage = require('../notifications/NotificationMessage');
const NewOrderNotification = require('../notifications/NewOrderNotification');
const OrderStatusNotification = require('../notifications/OrderStatusNotification');
const { renderNotificationText, orderRef } = require('../notifications/notificationTemplates');
const Notification = require('../models/Notification');
const order = { _id: '0'.repeat(18) + '000201', buyerId: 'a'.repeat(24), sellerId: 'b'.repeat(24), status: 'pending' };
describe('TC-F04 notification messages and validation', function () {
  it('requires a concrete subclass and valid identities', function () {
    expect(() => new NotificationMessage(order, order.sellerId)).to.throw('concrete');
    expect(() => new NewOrderNotification({ ...order, _id: 'bad' })).to.throw('identity');
    expect(() => new NewOrderNotification({ ...order, status: 'accepted' })).to.throw('pending');
    expect(() => orderRef('bad')).to.throw();
    expect(() => renderNotificationText('unknown', 'pending', order._id)).to.throw();
  });
  it('creates a private-data-free Seller message with five persisted fields', function () {
    const message = new NewOrderNotification(order);
    expect(message.toRecord()).to.deep.equal({ dedupeKey: `${order._id}:created`, recipientId: order.sellerId, orderId: order._id, type: 'order.created', status: 'pending' });
    expect(message.text).to.deep.equal({ title: 'New order request', message: 'Request …000201 is waiting for your review.' });
    expect(Object.keys(message)).to.deep.equal([]);
  });
  for (const status of ['accepted', 'rejected', 'completed']) {
    it('uses polymorphism for the Buyer '+status+' message', function () {
      const messages = [new NewOrderNotification(order), new OrderStatusNotification({ ...order, status })];
      const records = messages.map(message => message.toRecord());
      expect(records[1].recipientId).to.equal(order.buyerId);
      expect(records[1].dedupeKey).to.equal(`${order._id}:${status}`);
      expect(messages[1].text.title).to.equal('Your request was '+status);
      expect(messages[1].text.message).to.equal('Request …000201 is now '+status+'.');
    });
  }
  it('rejects unsupported status notifications', function () {
    for (const status of ['pending', 'unknown']) expect(() => new OrderStatusNotification({ ...order, status })).to.throw('status');
  });
  it('validates the schema and unique-key definition without a database', async function () {
    const record = new NewOrderNotification(order).toRecord();
    const good = new Notification(record); await good.validate();
    expect(good.readAt).to.equal(null);
    expect(Notification.schema.indexes()).to.deep.include([{ dedupeKey: 1 }, { unique: true, background: true }]);
    for (const change of [{ status: 'accepted' }, { dedupeKey: 'wrong' }, { recipientId: null }]) {
      let failure; try { await new Notification({ ...record, ...change }).validate(); } catch (e) { failure = e; }
      expect(failure).to.have.property('name', 'ValidationError');
    }
  });
});
