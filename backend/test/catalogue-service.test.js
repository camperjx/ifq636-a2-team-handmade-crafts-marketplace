const { expect } = require('chai');
const sinon = require('sinon');
const { CatalogueService } = require('../services/CatalogueService');
const { SORT_STRATEGIES } = require('../services/catalogue/sortStrategies');
const { escapeRegExp } = require('../utils/escapeRegExp');

describe('TC-F01 catalogue query parsing', function () {
  const service = new CatalogueService({ productModel: {} });
  const parse = query => service.parseQuery(query);

  it('defaults to newest with no keyword', function () {
    expect(parse({})).to.deep.equal({ ok: true, values: { q: undefined, sort: 'newest' }, errors: {} });
  });
  it('trims the keyword and treats blank text as no keyword', function () {
    expect(parse({ q: '  Mug ' }).values.q).to.equal('Mug');
    expect(parse({ q: '   ' }).values.q).to.equal(undefined);
    expect(parse({ q: '' }).ok).to.equal(true);
  });
  it('counts Unicode code points for the 100 character limit', function () {
    expect(parse({ q: '😀'.repeat(100) }).ok).to.equal(true);
    expect(parse({ q: '😀'.repeat(101) }).errors.q).to.equal('Use at most 100 characters.');
  });
  it('accepts both sort strategies', function () {
    expect(parse({ sort: 'newest' }).values.sort).to.equal('newest');
    expect(parse({ sort: 'price_asc' }).values.sort).to.equal('price_asc');
  });
  for (const [label, query, field] of [
    ['an unknown key', { status: 'archived' }, '_form'],
    ['a repeated q', { q: ['a', 'b'] }, 'q'],
    ['an operator object', { q: { $ne: 'x' } }, 'q'],
    ['an unknown sort', { sort: 'price_desc' }, 'sort'],
    ['an empty sort', { sort: '' }, 'sort'],
    ['an inherited property name as sort', { sort: 'toString' }, 'sort'],
  ]) it('rejects ' + label, function () {
    const result = parse(query);
    expect(result.ok).to.equal(false);
    expect(result.errors).to.have.property(field);
  });
});

describe('TC-F01 catalogue search strategies', function () {
  let find, sort, service;
  beforeEach(function () {
    sort = sinon.stub().returns({ lean: async () => [] });
    find = sinon.stub().returns({ sort });
    service = new CatalogueService({ productModel: { find } });
  });

  it('always limits results to active products', async function () {
    await service.search({});
    expect(find.firstCall.args[0]).to.deep.equal({ status: 'active' });
  });
  it('matches the title literally and case-insensitively', async function () {
    await service.search({ q: '.*' });
    expect(find.firstCall.args[0]).to.deep.equal({ status: 'active', title: { $regex: '\\.\\*', $options: 'i' } });
  });
  it('swaps the ordering by strategy without changing the filter', async function () {
    await service.search({ q: 'mug', sort: 'newest' });
    await service.search({ q: 'mug', sort: 'price_asc' });
    expect(find.firstCall.args[0]).to.deep.equal(find.secondCall.args[0]);
    expect(sort.firstCall.args[0]).to.deep.equal({ createdAt: -1, _id: -1 });
    expect(sort.secondCall.args[0]).to.deep.equal({ priceCents: 1, _id: 1 });
  });
  it('refuses an unknown strategy even if parsing was skipped', async function () {
    let failure;
    try { await service.search({ sort: 'price_desc' }); } catch (error) { failure = error; }
    expect(failure).to.be.instanceOf(Error);
    sinon.assert.notCalled(find);
  });
  it('keeps the strategy table read-only', function () {
    expect(Object.isFrozen(SORT_STRATEGIES)).to.equal(true);
  });
});

describe('TC-F01 escapeRegExp', function () {
  it('escapes every metacharacter', function () {
    const special = '.*+?^${}()|[]\\';
    expect(new RegExp('^' + escapeRegExp(special) + '$').test(special)).to.equal(true);
  });
  it('leaves ordinary text unchanged', function () {
    expect(escapeRegExp('Ceramic mug')).to.equal('Ceramic mug');
  });
});
