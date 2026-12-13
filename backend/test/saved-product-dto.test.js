const { expect } = require('chai');
const { toSavedItemDto } = require('../utils/savedProductDto');

describe('TC-F03 saved item DTO', function () {
  const relation = { productId: 'a'.repeat(24), createdAt: new Date('2026-12-04T09:00:00Z') };
  const product = { _id: 'a'.repeat(24), sellerId: 'c'.repeat(24), title: 'Ceramic Mug', description: 'Mug', category: 'Ceramics', priceCents: 2500, status: 'active', createdAt: new Date(), updatedAt: new Date(), __v: 0 };

  it('returns the public Product fields for an active product', function () {
    const dto = toSavedItemDto(relation, product);
    expect(dto.productId).to.equal(relation.productId);
    expect(dto.savedAt).to.equal(relation.createdAt);
    expect(Object.keys(dto.product).sort()).to.deep.equal(['category', 'createdAt', 'description', 'id', 'priceCents', 'sellerId', 'status', 'title', 'updatedAt']);
  });
  it('returns null for an archived or missing product', function () {
    expect(toSavedItemDto(relation, { ...product, status: 'archived' }).product).to.equal(null);
    expect(toSavedItemDto(relation, undefined).product).to.equal(null);
  });
});
