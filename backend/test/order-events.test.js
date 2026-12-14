const { expect } = require('chai');
const { createOrderEvents } = require('../events/OrderEvents');
describe('TC-F04 awaited Observer', function () {
  it('awaits subscribers in order', async function () {
    const events = createOrderEvents(); let release; const trace = [];
    const gate = new Promise(resolve => { release = resolve; });
    events.subscribe('order.created', async () => { await gate; trace.push('first'); });
    events.subscribe('order.created', () => trace.push('second'));
    let finished = false; const pending = events.publish('order.created', {}).then(() => { finished = true; });
    await Promise.resolve(); expect(finished).to.equal(false);
    release(); await pending; expect(trace).to.deep.equal(['first', 'second']);
  });
  it('propagates subscriber errors and supports unsubscribe/no subscribers', async function () {
    const events = createOrderEvents(); const failure = new Error('write failed');
    const stop = events.subscribe('order.created', async () => { throw failure; });
    let caught; try { await events.publish('order.created', {}); } catch (e) { caught = e; }
    expect(caught).to.equal(failure); stop(); stop(); await events.publish('order.created', {});
    expect(() => events.subscribe('other', () => {})).to.throw();
    expect(() => events.subscribe('order.created', null)).to.throw();
  });
});
