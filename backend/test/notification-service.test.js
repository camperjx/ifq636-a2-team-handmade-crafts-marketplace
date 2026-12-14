const { expect } = require('chai');
const sinon = require('sinon');
const NotificationService = require('../services/NotificationService');
const { createOrderEvents } = require('../events/OrderEvents');
const { registerNotifications } = require('../bootstrap/registerNotifications');
describe('TC-F04 notification service lifecycle', function () {
  it('registers once, delegates through factory/adapter, and disposes safely', async function () {
    const adapter = { save: sinon.stub().resolves({ stored: true }) }; const message = {};
    const factory = sinon.stub().returns(message); const events = createOrderEvents(); const order = {};
    const service = new NotificationService({ adapter, factory });
    const stop = registerNotifications({ service, events });
    expect(registerNotifications({ service, events })).to.equal(stop);
    await events.publish('order.created', { order });
    sinon.assert.calledOnce(adapter.save); sinon.assert.calledWithExactly(factory, 'order.created', order);
    stop(); stop(); await events.publish('order.created', { order }); sinon.assert.calledOnce(adapter.save);
    const again = service.register(events); stop(); expect(service.register(events)).to.equal(again); await events.publish('order.status_changed', { order });
    expect(adapter.save.callCount).to.equal(2); again();
  });
  it('propagates storage failure to the publishing OrderService', async function () {
    const failure = new Error('offline'); const service = new NotificationService({ adapter: { save: async () => { throw failure; } }, factory: () => ({}) });
    let caught; try { await service.notify('order.created', {}); } catch (e) { caught = e; }
    expect(caught).to.equal(failure);
  });
});
