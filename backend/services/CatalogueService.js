const Product = require('../models/Product');
const { SORT_STRATEGIES, DEFAULT_SORT } = require('./catalogue/sortStrategies');
const { escapeRegExp } = require('../utils/escapeRegExp');

const QUERY_KEYS = Object.freeze(['q', 'sort']);
const Q_MAX_CODE_POINTS = 100;

class CatalogueService {
  #productModel;
  #strategies;

  // Keep the model object (not Product.find) so tests can stub its methods.
  constructor({ productModel = Product, strategies = SORT_STRATEGIES } = {}) {
    this.#productModel = productModel;
    this.#strategies = strategies;
  }

  parseQuery(rawQuery = {}) {
    const errors = {};
    const values = { q: undefined, sort: DEFAULT_SORT };
    const keys = Object.keys(rawQuery);
    if (keys.some(key => !QUERY_KEYS.includes(key))) errors._form = 'Only q and sort are supported.';
    for (const key of QUERY_KEYS) {
      if (rawQuery[key] !== undefined && typeof rawQuery[key] !== 'string') errors[key] = 'Send this value once as text.';
    }
    if (typeof rawQuery.q === 'string') {
      const q = rawQuery.q.trim();
      if (Array.from(q).length > Q_MAX_CODE_POINTS) errors.q = 'Use at most 100 characters.';
      else if (q) values.q = q;
    }
    if (typeof rawQuery.sort === 'string') {
      if (Object.prototype.hasOwnProperty.call(this.#strategies, rawQuery.sort)) values.sort = rawQuery.sort;
      else errors.sort = 'Choose Newest or Price: low to high.';
    }
    return { ok: Object.keys(errors).length === 0, values, errors };
  }

  async search({ q, sort = DEFAULT_SORT } = {}) {
    const order = this.#strategyFor(sort)();
    const filter = { status: 'active' };
    if (q) filter.title = { $regex: escapeRegExp(q), $options: 'i' };
    return this.#productModel.find(filter).sort(order).lean();
  }

  #strategyFor(sort) {
    if (!Object.prototype.hasOwnProperty.call(this.#strategies, sort)) throw new Error('Unknown catalogue sort.');
    return this.#strategies[sort];
  }
}

module.exports = { CatalogueService, Q_MAX_CODE_POINTS };
