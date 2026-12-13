const { randomBytes } = require('crypto');
const chai = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const SavedProduct = require('../models/SavedProduct');
const app = require('../server');
chai.use(require('chai-http'));
const { expect } = chai;
const lean = value => ({ lean: async () => value });

describe('TC-F02 saved-product mutations', function () {
  const ids = { buyer: 'a'.repeat(24), other: 'b'.repeat(24), seller: 'c'.repeat(24) };
  const productId = 'd'.repeat(24);
  const savedAt = new Date('2026-12-04T09:00:00Z');
  const relation = { _id: 'e'.repeat(24), userId: ids.buyer, productId, createdAt: savedAt };
  const active = { _id: productId, sellerId: ids.seller, title: 'Ceramic Mug', priceCents: 2500, status: 'active' };
  let previous, tokens;
  before(function () {
    previous = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(32).toString('hex');
    tokens = Object.fromEntries(Object.entries(ids).map(([role, id]) => [role, jwt.sign({ id }, process.env.JWT_SECRET)]));
  });
  after(function () { if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; });
  beforeEach(function () {
    sinon.stub(User, 'findById').callsFake(id => ({ select: () => lean({ _id: id, role: id === ids.seller ? 'seller' : 'buyer' }) }));
  });
  afterEach(function () { sinon.restore(); });
  function call(method, suffix, role, body) {
    const req = chai.request(app)[method]('/api/saved-products' + suffix);
    if (role) req.set('Authorization', 'Bearer ' + tokens[role]);
    return body === undefined ? req : req.send(body);
  }

  it('creates a new relationship with 201 for an active product', async function () {
    sinon.stub(SavedProduct, 'findOne').returns(lean(null));
    sinon.stub(Product, 'findById').returns(lean(active));
    const create = sinon.stub(SavedProduct, 'create').resolves(relation);
    const res = await call('put', '/' + productId, 'buyer');
    expect(res.status).to.equal(201);
    expect(res.body).to.deep.equal({ item: { productId, savedAt: savedAt.toISOString() } });
    expect(res.headers['cache-control']).to.equal('no-store');
    expect(create.firstCall.args[0]).to.deep.equal({ userId: ids.buyer, productId });
  });
  it('returns 200 for an existing relationship without writing or exposing the product', async function () {
    sinon.stub(SavedProduct, 'findOne').returns(lean(relation));
    const read = sinon.stub(Product, 'findById'); const create = sinon.stub(SavedProduct, 'create');
    const res = await call('put', '/' + productId, 'buyer', {});
    expect(res.status).to.equal(200);
    expect(Object.keys(res.body.item)).to.deep.equal(['productId', 'savedAt']);
    sinon.assert.notCalled(read); sinon.assert.notCalled(create);
  });
  it('treats a concurrent duplicate save as the existing relationship', async function () {
    const findOne = sinon.stub(SavedProduct, 'findOne');
    findOne.onFirstCall().returns(lean(null)); findOne.onSecondCall().returns(lean(relation));
    sinon.stub(Product, 'findById').returns(lean(active));
    sinon.stub(SavedProduct, 'create').rejects(Object.assign(new Error('E11000'), { code: 11000, keyPattern: { userId: 1, productId: 1 } }));
    expect((await call('put', '/' + productId, 'buyer')).status).to.equal(200);
  });
  it('does not hide other database errors', async function () {
    sinon.stub(SavedProduct, 'findOne').returns(lean(null));
    sinon.stub(Product, 'findById').returns(lean(active));
    sinon.stub(SavedProduct, 'create').rejects(new Error('database unavailable'));
    const res = await call('put', '/' + productId, 'buyer');
    expect(res.status).to.equal(500); expect(res.body).not.to.have.property('item');
  });
  for (const [label, product] of [['archived', { ...active, status: 'archived' }], ['missing', null]]) {
    it('returns 404 for a ' + label + ' product without a relationship', async function () {
      sinon.stub(SavedProduct, 'findOne').returns(lean(null));
      sinon.stub(Product, 'findById').returns(lean(product));
      const create = sinon.stub(SavedProduct, 'create');
      expect((await call('put', '/' + productId, 'buyer')).status).to.equal(404);
      sinon.assert.notCalled(create);
    });
  }
  for (const [role, status] of [[null, 401], ['seller', 403]]) {
    it('rejects ' + String(role) + ' with ' + status + ' before any database call', async function () {
      const findOne = sinon.stub(SavedProduct, 'findOne'); const remove = sinon.stub(SavedProduct, 'deleteOne');
      expect((await call('put', '/' + productId, role)).status).to.equal(status);
      expect((await call('delete', '/' + productId, role)).status).to.equal(status);
      expect((await call('put', '/bad-id', role)).status).to.equal(status);
      sinon.assert.notCalled(findOne); sinon.assert.notCalled(remove);
    });
  }
  it('rejects a malformed ID and any body field', async function () {
    const findOne = sinon.stub(SavedProduct, 'findOne');
    expect((await call('put', '/bad-id', 'buyer')).body.code).to.equal('INVALID_PRODUCT_ID');
    expect((await call('put', '/' + productId, 'buyer', { userId: ids.other })).status).to.equal(400);
    expect((await call('put', '/' + productId, 'buyer', [])).status).to.equal(400);
    sinon.assert.notCalled(findOne);
  });
  it('rejects mutation query parameters before reading or deleting saved data', async function () {
    const read = sinon.stub(SavedProduct, 'findOne');
    const remove = sinon.stub(SavedProduct, 'deleteOne');
    for (const method of ['put', 'delete']) {
      const res = await call(method, '/' + productId + '?userId=' + ids.other, 'buyer');
      expect(res.status).to.equal(400);
      expect(res.body.code).to.equal('VALIDATION_ERROR');
    }
    sinon.assert.notCalled(read); sinon.assert.notCalled(remove);
  });
  it('removes only the authenticated Buyer relationship and returns 204 every time', async function () {
    const remove = sinon.stub(SavedProduct, 'deleteOne').resolves({ deletedCount: 0 });
    const productDelete = sinon.stub(Product, 'deleteOne');
    for (let i = 0; i < 2; i += 1) expect((await call('delete', '/' + productId, 'buyer')).status).to.equal(204);
    expect(remove.firstCall.args[0]).to.deep.equal({ userId: ids.buyer, productId });
    sinon.assert.notCalled(productDelete);
  });
});
