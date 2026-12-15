const { randomBytes } = require('crypto');
const chai = require('chai'); const sinon = require('sinon'); const jwt = require('jsonwebtoken');
const User = require('../models/User'); const Product = require('../models/Product'); const Order = require('../models/Order');
const Notification = require('../models/Notification'); const app = require('../server');
const { registerNotifications } = require('../bootstrap/registerNotifications');
chai.use(require('chai-http')); const { expect } = chai; const lean = value => ({ lean: async () => value });
const ids = { buyer: 'a'.repeat(24), seller: 'b'.repeat(24), other: 'e'.repeat(24), product: 'c'.repeat(24), order: 'd'.repeat(24) };
const order = { _id: ids.order, buyerId: ids.buyer, sellerId: ids.seller, productId: ids.product, productTitle: 'Mug', unitPriceCents: 2500, quantity: 1, totalCents: 2500, status: 'pending', createdAt: new Date('2026-12-01'), updatedAt: new Date('2026-12-01') };
describe('TC-F04 notification-aware Order HTTP contracts', function () {
  let stop, previous, tokens, write, product;
  before(function () {
    previous = process.env.JWT_SECRET; process.env.JWT_SECRET = randomBytes(32).toString('hex');
    tokens = Object.fromEntries(['buyer', 'seller', 'other'].map(role => [role, jwt.sign({ id: ids[role] }, process.env.JWT_SECRET)]));
    stop = registerNotifications();
  });
  after(function () { stop(); if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; });
  beforeEach(function () {
    sinon.stub(User, 'findById').callsFake(id => ({ select: () => lean({ _id: id, role: id === ids.buyer ? 'buyer' : 'seller' }) }));
    product = sinon.stub(Product, 'findById').returns(lean({ _id: ids.product, sellerId: ids.seller, title: 'Mug', priceCents: 2500, status: 'active' }));
    sinon.stub(Order, 'create').resolves(order); write = sinon.stub(Notification, 'create').resolves({});
  });
  afterEach(function () { sinon.restore(); });
  const create = (role = 'buyer', body = { productId: ids.product, quantity: 1 }) => {
    const request = chai.request(app).post('/api/orders');
    if (role) request.set('Authorization', 'Bearer ' + tokens[role]); return request.send(body);
  };
  it('creates one Seller notification after a successful POST', async function () {
    const res = await create(); expect(res.status).to.equal(201);
    expect(write.firstCall.args[0]).to.deep.equal({ dedupeKey: `${ids.order}:created`, recipientId: ids.seller, orderId: ids.order, type: 'order.created', status: 'pending' });
  });
  it('returns the same success body if notification storage fails', async function () {
    const expected = (await create()).body; write.rejects(new Error('private failure')); const log = sinon.stub(console, 'error');
    const res = await create(); expect(res.status).to.equal(201); expect(res.body).to.deep.equal(expected); sinon.assert.calledOnce(log);
  });
  it('does not notify for 401, 403, 400, 404 or 409', async function () {
    expect((await create(null)).status).to.equal(401); expect((await create('seller')).status).to.equal(403);
    expect((await create('buyer', { productId: ids.product, quantity: 0 })).status).to.equal(400);
    product.returns(lean(null)); expect((await create()).status).to.equal(404);
    product.returns(lean({ status: 'archived' })); expect((await create()).status).to.equal(409); sinon.assert.notCalled(write);
  });
});

describe('TC-F05 status notifications preserve HTTP contracts',function(){
  let previous,tokens,stop,read,update,write;
  before(function(){previous=process.env.JWT_SECRET;process.env.JWT_SECRET=randomBytes(32).toString('hex');tokens=Object.fromEntries(['buyer','seller','other'].map(role=>[role,jwt.sign({id:ids[role]},process.env.JWT_SECRET)]));stop=registerNotifications();});
  after(function(){stop();if(previous===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=previous;});
  beforeEach(function(){
    sinon.stub(User,'findById').callsFake(id=>({select:()=>lean({_id:id,role:id===ids.buyer?'buyer':'seller'})}));
    read=sinon.stub(Order,'findById').returns(lean(order));update=sinon.stub(Order,'findOneAndUpdate');write=sinon.stub(Notification,'create').resolves({});
  });
  afterEach(()=>sinon.restore());
  const patch=(role,body,id=ids.order)=>chai.request(app).patch('/api/orders/'+id+'/status').set('Authorization','Bearer '+tokens[role]).send(body);
  for(const [from,to]of[['pending','accepted'],['pending','rejected'],['accepted','completed']])it('notifies the Buyer for '+to,async function(){
    read.returns(lean({...order,status:from}));update.returns(lean({...order,status:to}));
    expect((await patch('seller',{status:to,expectedStatus:from})).status).to.equal(200);
    expect(write.firstCall.args[0]).to.include({recipientId:ids.buyer,dedupeKey:`${ids.order}:${to}`,status:to});
  });
  it('does not notify for wrong roles, invalid IDs, ownership, invalid body or stale state',async function(){
    expect((await patch('buyer',{status:'accepted',expectedStatus:'pending'})).status).to.equal(403);
    expect((await patch('seller',{},'bad')).status).to.equal(400);
    expect((await patch('other',{})).status).to.equal(403);expect((await patch('seller',{})).status).to.equal(400);
    update.returns(lean(null));read.onSecondCall().returns(lean({...order,status:'rejected'}));
    expect((await patch('seller',{status:'accepted',expectedStatus:'pending'})).status).to.equal(409);sinon.assert.notCalled(write);
  });
  it('returns 200 and the updated Order if notification storage fails',async function(){
    update.returns(lean({...order,status:'accepted'}));write.rejects(new Error('private'));sinon.stub(console,'error');
    const res=await patch('seller',{status:'accepted',expectedStatus:'pending'});expect(res.status).to.equal(200);expect(res.body.order.status).to.equal('accepted');
  });
});
