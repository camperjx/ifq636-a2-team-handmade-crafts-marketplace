const { expect } = require('chai');
const db = require('../helpers/a2TestDatabase');
const uri = db.enabled ? db.configureA2TestEnvironment() : null;
const app = require('../../server');
const User = require('../../models/User');
const Product = require('../../models/Product');
const chai = require('chai');
chai.use(require('chai-http'));

(db.enabled ? describe : describe.skip)('TC-F01 catalogue search against MongoDB', function () {
  this.timeout(30000);
  const ids = {};
  before(async function () {
    await db.connectA2TestDatabase(uri, [User, Product]);
    await db.clearA2Collections();
    const seller = await User.create({ name: 'Seller A', email: 'seller.a@a2.test', password: 'Secret123!', role: 'seller' });
    const base = { sellerId: seller._id, description: 'Fixture', category: 'Ceramics' };
    const created = new Date('2026-12-01T00:00:00Z');
    const rows = await Product.create([
      { ...base, title: 'Ceramic Mug', priceCents: 2500, createdAt: created },
      { ...base, title: 'small mug', priceCents: 2500, createdAt: created },
      { ...base, title: 'Woven Bracelet', priceCents: 3000 },
      { ...base, title: 'Archived Mug', priceCents: 1000, status: 'archived' },
    ]);
    [ids.mug, ids.small, ids.bracelet, ids.archived] = rows.map(row => String(row._id));
  });
  after(async function () { await db.clearA2Collections(); await db.disconnectA2TestDatabase(); });
  const list = query => chai.request(app).get('/api/products' + query);

  it('matches titles case-insensitively and never returns archived products', async function () {
    const titles = (await list('?q=MUG')).body.products.map(row => row.title);
    expect(titles).to.have.members(['Ceramic Mug', 'small mug']);
  });
  it('treats regex characters literally', async function () {
    expect((await list('?q=' + encodeURIComponent('.*'))).body.products).to.deep.equal([]);
  });
  it('orders equal prices by _id ascending and equal dates by _id descending', async function () {
    const ascending = (await list('?q=mug&sort=price_asc')).body.products.map(row => row.id);
    expect(ascending).to.deep.equal([ids.mug, ids.small].sort());
    const newest = (await list('?q=mug&sort=newest')).body.products.map(row => row.id);
    expect(newest).to.deep.equal([ids.mug, ids.small].sort().reverse());
  });
});
