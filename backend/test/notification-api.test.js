// Notification API test suite //

const chai = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const app = require('../server');
chai.use(require('chai-http'));
const { expect } = chai;
 
const sellerId = 'a'.repeat(24);
const buyerId = 'b'.repeat(24);
const id = 'c'.repeat(24);
const lean = value => ({ lean: async () => value });
 
describe('TC-F06 notification read API', function () {
  let seller, buyer, stored;
 
  beforeEach(function () {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
    seller = 'Bearer ' + jwt.sign({ id: sellerId }, process.env.JWT_SECRET);
    buyer = 'Bearer ' + jwt.sign({ id: buyerId }, process.env.JWT_SECRET);
    // One notification, owned by the seller.
    stored = { _id: id, recipientId: sellerId, orderId: 'd'.repeat(24), type: 'order.created', status: 'pending', createdAt: new Date(), readAt: null };
    const mine = filter => String(filter.recipientId) === sellerId && (!filter._id || filter._id === id);
    sinon.stub(User, 'findById').callsFake(userId => ({ select: () => lean({ _id: userId, role: userId === sellerId ? 'seller' : 'buyer' }) }));
    sinon.stub(Notification, 'find').callsFake(filter => ({ sort: () => lean(mine(filter) ? [stored] : []) }));
    sinon.stub(Notification, 'findOneAndUpdate').callsFake((filter, update) => {
      if (!mine(filter) || stored.readAt) return lean(null);
      stored.readAt = update.$set.readAt;
      return lean(stored);
    });
    sinon.stub(Notification, 'findOne').callsFake(filter => lean(mine(filter) ? stored : null));
  });
  afterEach(function () { sinon.restore(); });
 
  const markRead = (notificationId, token, body = {}) => {
    const req = chai.request(app).patch(`/api/notifications/${notificationId}/read`);
    if (token) req.set('Authorization', token);
    return req.send(body);
  };
 
  it('lists only my own notifications, with only the safe fields', async function () {
    const mine = await chai.request(app).get('/api/notifications').set('Authorization', seller);
    expect(Object.keys(mine.body.notifications[0])).to.have.members(['id', 'orderId', 'type', 'status', 'title', 'message', 'createdAt', 'readAt']);
    const other = await chai.request(app).get('/api/notifications').set('Authorization', buyer);
    expect(other.body.notifications).to.deep.equal([]);
  });
 
  it('marks read once and keeps the first readAt when repeated', async function () {
    const first = await markRead(id, seller);
    const second = await markRead(id, seller);
    expect(first.status).to.equal(200);
    expect(second.body.notification.readAt).to.equal(first.body.notification.readAt);
  });
 
  it("returns 404 for another account's or a missing notification", async function () {
    expect((await markRead(id, buyer)).status).to.equal(404);
    expect((await markRead('0'.repeat(24), seller)).status).to.equal(404);
    expect(stored.readAt).to.equal(null);
  });
 
  it('returns 401 for a Guest and 400 for a bad ID, query or body', async function () {
    expect((await markRead(id, null)).status).to.equal(401);
    expect((await markRead('bad-id', seller)).status).to.equal(400);
    expect((await chai.request(app).get('/api/notifications?x=1').set('Authorization', seller)).status).to.equal(400);
    expect((await markRead(id, seller, { readAt: '2022-01-01' })).status).to.equal(400);
    expect(stored.readAt).to.equal(null);
  });

    it('returns a safe 500 when the database fails', async function () {
    Notification.find.throws(new Error('private db error'));
    const res = await chai.request(app).get('/api/notifications').set('Authorization', seller);
    expect(res.status).to.equal(500);
    expect(JSON.stringify(res.body)).not.to.include('private');
  });
});
 