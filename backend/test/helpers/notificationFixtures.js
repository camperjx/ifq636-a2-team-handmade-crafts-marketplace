const jwt = require('jsonwebtoken');
const chai = require('chai');
const db = require('./a2TestDatabase');
const uri = db.enabled ? db.configureA2TestEnvironment() : null;
const app = require('../../server');
const User = require('../../models/User');
const Product = require('../../models/Product');
const Order = require('../../models/Order');
const SavedProduct = require('../../models/SavedProduct');
const Notification = require('../../models/Notification');
const { registerNotifications } = require('../../bootstrap/registerNotifications');
chai.use(require('chai-http'));
function notificationFixtures() {
  const users = {}; let product; let stop;
  async function setup() {
    await db.connectA2TestDatabase(uri, [User, Product, Order, SavedProduct, Notification]);
    await db.clearA2Collections();
    for (const [key, role] of [['buyerA','buyer'], ['buyerB','buyer'], ['sellerA','seller'], ['sellerB','seller']]) {
      const user = await User.create({ name: key, email: key.toLowerCase()+'@a2.test', password: 'FixtureOnly123!', role });
      users[key] = { id: String(user._id), token: jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { algorithm:'HS256', expiresIn:'10m' }) };
    }
    product = await Product.create({ sellerId: users.sellerA.id, title:'Ceramic Mug', description:'Fixture', category:'Ceramics', priceCents:2500 });
    stop = registerNotifications();
  }
  async function cleanup() {
    if (stop) { stop(); stop = null; }
    if (require('mongoose').connection.readyState === 1) await db.clearA2Collections();
    await db.disconnectA2TestDatabase();
  }
  function call(method, path, account, body) {
    const req = chai.request(app)[method](path);
    if (account) req.set('Authorization', 'Bearer '+users[account].token);
    return body === undefined ? req : req.send(body);
  }
  function create(account='buyerA') { return call('post', '/api/orders', account, { productId:String(product._id), quantity:2 }); }
  return { setup, cleanup, call, create, users, get product() { return product; } };
}
module.exports = { notificationFixtures, db, uri, User, Product, Order, Notification };
