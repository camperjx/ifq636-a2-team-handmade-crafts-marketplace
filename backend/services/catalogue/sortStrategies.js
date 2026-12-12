// Strategy: each entry returns the MongoDB sort for one catalogue ordering.
// _id is the tie-breaker so products with the same value keep a stable order.
const SORT_STRATEGIES = Object.freeze({
  newest: () => ({ createdAt: -1, _id: -1 }),
  price_asc: () => ({ priceCents: 1, _id: 1 }),
});
const DEFAULT_SORT = 'newest';

module.exports = { SORT_STRATEGIES, DEFAULT_SORT };
