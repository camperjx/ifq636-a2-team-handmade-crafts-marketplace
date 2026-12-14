const EVENTS = Object.freeze(['order.created', 'order.status_changed']);
function createOrderEvents() {
  const subscriptions = new Map(EVENTS.map(event => [event, new Set()]));
  function subscribe(event, handler) {
    if (!subscriptions.has(event) || typeof handler !== 'function') throw new TypeError('Invalid Order subscription.');
    const handlers = subscriptions.get(event);
    handlers.add(handler);
    return () => handlers.delete(handler);
  }
  async function publish(event, payload) {
    if (!subscriptions.has(event)) throw new TypeError('Unsupported Order event.');
    // Await each observer; do not rely on EventEmitter.emit with async listeners.
    for (const handler of [...subscriptions.get(event)]) await handler(payload);
  }
  return Object.freeze({ subscribe, publish });
}
const orderEvents = createOrderEvents();
module.exports = { createOrderEvents, orderEvents };
