const { expect } = require('chai');
const sinon = require('sinon');
const MongoNotificationAdapter = require('../notifications/MongoNotificationAdapter');
const NotificationService = require('../services/NotificationService');

const userId = 'a'.repeat(24);
const id = 'b'.repeat(24);
const record = { _id: id, recipientId: userId, orderId: 'c'.repeat(24), type: 'order.created', status: 'pending', createdAt: new Date(), readAt: null };
const lean = value => ({ lean: sinon.stub().resolves(value) });

describe('TC-F06 notification read methods', function () {
  it('adapter lists notifications for the recipient, newest first', async function () {
    const sort = sinon.stub().returns(lean([record]));
    const model = { find: sinon.stub().returns({ sort }) };
    const rows = await new MongoNotificationAdapter(model).findForRecipient(userId);
    sinon.assert.calledWith(model.find, { recipientId: userId });
    sinon.assert.calledWith(sort, { createdAt: -1, _id: -1 });
    expect(rows).to.deep.equal([record]);
  });

  it('adapter only marks an unread notification owned by the recipient', async function () {
    const now = new Date();
    const model = { findOneAndUpdate: sinon.stub().returns(lean({ ...record, readAt: now })) };
    const result = await new MongoNotificationAdapter(model).markReadIfUnread(id, userId, now);
    sinon.assert.calledWith(model.findOneAndUpdate, { _id: id, recipientId: userId, readAt: null });
    expect(result.readAt).to.equal(now);
  });

  it('adapter returns null when the notification is missing or not owned', async function () {
    const model = { findOneAndUpdate: sinon.stub().returns(lean(null)), findOne: sinon.stub().returns(lean(null)) };
    expect(await new MongoNotificationAdapter(model).markReadIfUnread(id, userId, new Date())).to.equal(null);
  });

  it('service returns safe DTOs, or null when markRead finds nothing', async function () {
    const adapter = { findForRecipient: sinon.stub().resolves([record]), markReadIfUnread: sinon.stub().resolves(null) };
    const service = new NotificationService({ adapter });
    const [dto] = await service.listMine(userId);
    expect(Object.keys(dto)).to.have.members(['id', 'orderId', 'type', 'status', 'title', 'message', 'createdAt', 'readAt']);
    expect(await service.markRead(userId, id)).to.equal(null);
  });

  it('service markRead returns a DTO for my notification', async function () {
    const adapter = { markReadIfUnread: sinon.stub().resolves({ ...record, readAt: new Date() }) };
    const dto = await new NotificationService({ adapter }).markRead(userId, id);
    expect(dto.id).to.equal(id);
  });
});