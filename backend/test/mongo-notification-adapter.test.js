const { expect } = require('chai');
const sinon = require('sinon');
const MongoNotificationAdapter = require('../notifications/MongoNotificationAdapter');
describe('TC-F04 notification Adapter', function () {
  it('adapts a message to one stored record', async function () {
    const record = { dedupeKey: 'key' }; const create = sinon.stub().resolves({});
    expect(await new MongoNotificationAdapter({ create }).save({ toRecord: () => record })).to.deep.equal({ stored: true, duplicate: false });
    sinon.assert.calledWithExactly(create, record);
  });
  it('handles only the dedupeKey duplicate', async function () {
    const create = sinon.stub(); const adapter = new MongoNotificationAdapter({ create }); const message = { toRecord: () => ({}) };
    create.rejects({ code: 11000, keyPattern: { dedupeKey: 1 } });
    expect((await adapter.save(message)).duplicate).to.equal(true);
    for (const failure of [{ code: 11000, keyPattern: { other: 1 } }, new Error('offline')]) {
      create.rejects(failure); let caught; try { await adapter.save(message); } catch (e) { caught = e; }
      expect(caught).to.equal(failure);
    }
  });
});
