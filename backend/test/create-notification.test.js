const { expect } = require('chai');
const createNotification = require('../notifications/createNotification');
const NewOrderNotification = require('../notifications/NewOrderNotification');
const OrderStatusNotification = require('../notifications/OrderStatusNotification');
const order = { _id: 'd'.repeat(24), sellerId: 'a'.repeat(24), buyerId: 'b'.repeat(24), status: 'pending' };
describe('TC-F04 Simple Factory', function () {
  it('selects the two concrete message types', function () {
    expect(createNotification('order.created', order)).to.be.instanceOf(NewOrderNotification);
    expect(createNotification('order.status_changed', { ...order, status: 'accepted' })).to.be.instanceOf(OrderStatusNotification);
  });
  it('rejects events outside the contract', function () { expect(() => createNotification('product.changed', order)).to.throw(); });
});
