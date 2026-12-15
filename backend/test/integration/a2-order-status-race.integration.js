const { expect } = require('chai');
const { notificationFixtures, db, Product, Order, Notification } = require('../helpers/notificationFixtures');
(db.enabled ? describe : describe.skip)('TC-F05/TC-F07 status races and snapshots',function(){
  this.timeout(30000);const h=notificationFixtures();before(h.setup);after(h.cleanup);
  const change=(id,status,expectedStatus,account='sellerA')=>h.call('patch',`/api/orders/${id}/status`,account,{status,expectedStatus});
  it('stores accepted/completed once, rejects reopening and ignores Product changes',async function(){
    const created=await h.create();expect(created.status).to.equal(201);const id=created.body.order.id;
    expect((await change(id,'accepted','pending')).status).to.equal(200);
    expect((await change(id,'completed','accepted')).status).to.equal(200);
    expect((await change(id,'completed','accepted')).status).to.equal(409);
    const notices=await Notification.find({orderId:id,recipientId:h.users.buyerA.id}).sort({createdAt:1}).lean();
    expect(notices.map(n=>n.status)).to.deep.equal(['accepted','completed']);
    const before=await Notification.countDocuments({});
    expect((await h.call('patch','/api/products/'+h.product._id,'sellerA',{priceCents:3500})).status).to.equal(200);
    expect((await h.call('patch','/api/products/'+h.product._id,'sellerA',{status:'archived'})).status).to.equal(200);
    const saved=await Order.findById(id).lean();expect(saved).to.include({unitPriceCents:2500,totalCents:5000,productTitle:'Ceramic Mug'});
    expect(await Notification.countDocuments({})).to.equal(before);
  });
  it('allows one winner under concurrent accept/reject and none for a non-owner',async function(){
    const product=await Product.create({sellerId:h.users.sellerA.id,title:'Race mug',description:'Fixture',category:'Ceramics',priceCents:2500});
    const created=await h.call('post','/api/orders','buyerA',{productId:String(product._id),quantity:1});const id=created.body.order.id;
    expect((await change(id,'accepted','pending','sellerB')).status).to.equal(403);
    expect(await Notification.countDocuments({orderId:id,recipientId:h.users.buyerA.id})).to.equal(0);
    // Run competing status updates to verify that only one succeeds.
    const responses=await Promise.all([change(id,'accepted','pending'),change(id,'rejected','pending')]);
    expect(responses.map(r=>r.status).sort()).to.deep.equal([200,409]);
    const winner=responses.find(r=>r.status===200).body.order.status;
    const notices=await Notification.find({orderId:id,recipientId:h.users.buyerA.id}).lean();
    expect(notices).to.have.length(1);expect(notices[0].status).to.equal(winner);
  });
});
