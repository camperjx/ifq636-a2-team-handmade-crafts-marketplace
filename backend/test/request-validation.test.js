const { expect } = require('chai');
const sinon = require('sinon');
const { requireObjectIdParam, requireEmptyBody, rejectQuery, noStore } = require('../middleware/requestValidation');

function response() {
  const res = {};
  res.status = sinon.stub().returns(res);
  res.json = sinon.stub().returns(res);
  res.set = sinon.stub().returns(res);
  return res;
}

describe('TC-F02 request validation chain links', function () {
  it('passes a valid ObjectId and stops a malformed one', function () {
    const handler = requireObjectIdParam('productId', 'INVALID_PRODUCT_ID');
    const next = sinon.spy();
    handler({ params: { productId: 'a'.repeat(24) } }, response(), next);
    sinon.assert.calledOnce(next);
    for (const id of ['bad', 'a'.repeat(23), 'z'.repeat(24), undefined]) {
      const res = response(); const stop = sinon.spy();
      handler({ params: { productId: id } }, res, stop);
      sinon.assert.notCalled(stop);
      sinon.assert.calledWith(res.status, 400);
      expect(res.json.firstCall.args[0].code).to.equal('INVALID_PRODUCT_ID');
    }
  });
  it('accepts only a missing or empty JSON object body', function () {
    for (const body of [undefined, {}]) {
      const next = sinon.spy(); requireEmptyBody({ body }, response(), next); sinon.assert.calledOnce(next);
    }
    for (const body of [{ userId: 'a'.repeat(24) }, [], null, 'text']) {
      const res = response(); const next = sinon.spy();
      requireEmptyBody({ body }, res, next);
      sinon.assert.notCalled(next); sinon.assert.calledWith(res.status, 400);
    }
  });
  it('rejects any query parameter', function () {
    const next = sinon.spy(); rejectQuery({ query: {} }, response(), next); sinon.assert.calledOnce(next);
    const res = response(); const stop = sinon.spy();
    rejectQuery({ query: { userId: 'x' } }, res, stop);
    sinon.assert.notCalled(stop); sinon.assert.calledWith(res.status, 400);
  });
  it('marks private responses as no-store', function () {
    const res = response(); const next = sinon.spy();
    noStore({}, res, next);
    sinon.assert.calledWith(res.set, 'Cache-Control', 'no-store'); sinon.assert.calledOnce(next);
  });
});
