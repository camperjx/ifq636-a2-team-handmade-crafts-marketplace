const { expect } = require('chai');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const db = require('../helpers/a2TestDatabase');
const uri = db.enabled ? db.configureA2TestEnvironment() : null;
const app = require('../../server');
const User = require('../../models/User');
const Product = require('../../models/Product');
const SavedProduct = require('../../models/SavedProduct');
const chai = require('chai');
chai.use(require('chai-http'));

(db.enabled ? describe : describe.skip)('TC-F02/TC-F03 saved products against MongoDB', function () {
  this.timeout(30000);
  const accounts = {}; const products = {};
  before(async function () {
    await db.connectA2TestDatabase(uri, [User, Product, SavedProduct]);
    await db.clearA2Collections();
    for (const [key, role] of [['buyerA', 'buyer'], ['buyerB', 'buyer'], ['seller', 'seller']]) {
      const user = await User.create({ name: key, email: key.toLowerCase() + '@a2.test', password: 'Secret123!', role });
      accounts[key] = { id: String(user._id), token: jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '10m' }) };
    }
    const base = { sellerId: accounts.seller.id, description: 'Fixture', category: 'Ceramics', priceCents: 2500 };
    products.mug = String((await Product.create({ ...base, title: 'Ceramic Mug' }))._id);
    products.bowl = String((await Product.create({ ...base, title: 'Bowl' }))._id);
  });
  after(async function () { await db.clearA2Collections(); await db.disconnectA2TestDatabase(); });
  const call = (method, suffix, account) => chai.request(app)[method]('/api/saved-products' + suffix).set('Authorization', 'Bearer ' + account.token);

  it('keeps one relationship when the same Buyer saves concurrently', async function () {
    const [first, second] = await Promise.all([call('put', '/' + products.mug, accounts.buyerA), call('put', '/' + products.mug, accounts.buyerA)]);
    expect([first.status, second.status].sort()).to.deep.equal([200, 201]);
    expect(await SavedProduct.countDocuments({ userId: accounts.buyerA.id, productId: products.mug })).to.equal(1);
  });
  it('isolates Buyers and hides a product archived after saving', async function () {
    await call('put', '/' + products.bowl, accounts.buyerA);
    await Product.updateOne({ _id: products.bowl }, { $set: { status: 'archived' } });
    const mine = (await call('get', '', accounts.buyerA)).body.items;
    expect(mine.map(item => item.productId)).to.have.members([products.mug, products.bowl]);
    expect(mine.find(item => item.productId === products.bowl).product).to.equal(null);
    expect((await call('get', '', accounts.buyerB)).body.items).to.deep.equal([]);
  });
  it('keeps saved products after the database connection restarts', async function () {
    await mongoose.disconnect();
    await db.connectA2TestDatabase(uri);
    expect((await call('get', '', accounts.buyerA)).body.items).to.have.length(2);
  });
  it('removes the relationship but never the Product', async function () {
    expect((await call('delete', '/' + products.mug, accounts.buyerA)).status).to.equal(204);
    expect((await call('delete', '/' + products.mug, accounts.buyerA)).status).to.equal(204);
    expect(await Product.countDocuments({ _id: products.mug })).to.equal(1);
    expect(await SavedProduct.countDocuments({ userId: accounts.buyerA.id, productId: products.mug })).to.equal(0);
  });
});
