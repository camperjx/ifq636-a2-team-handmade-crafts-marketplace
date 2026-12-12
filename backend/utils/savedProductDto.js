const { toProductDto } = require('./productDto');

// Unavailable (archived or deleted) products are returned as null so no old
// title, price or Seller data leaves the server.
function toSavedItemDto(relation, product) {
  return {
    productId: String(relation.productId),
    savedAt: relation.createdAt,
    product: product && product.status === 'active' ? toProductDto(product) : null,
  };
}

module.exports = { toSavedItemDto };
