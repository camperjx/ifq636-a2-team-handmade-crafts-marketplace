const { saveForBuyer, removeForBuyer, listForBuyer } = require('../services/savedProducts');

const notFound = res => res.status(404).json({ code: 'PRODUCT_NOT_FOUND', message: 'This product is not available.' });

async function saveProduct(req, res, next) {
  try {
    const result = await saveForBuyer(req.user._id, req.params.productId);
    if (result.notFound) return notFound(res);
    return res.status(result.created ? 201 : 200).json({ item: result.item });
  } catch (error) { return next(error); }
}

async function removeSavedProduct(req, res, next) {
  try {
    await removeForBuyer(req.user._id, req.params.productId);
    return res.status(204).end();
  } catch (error) { return next(error); }
}

async function listSavedProducts(req, res, next) {
  try {
    return res.json({ items: await listForBuyer(req.user._id) });
  } catch (error) { return next(error); }
}

module.exports = { saveProduct, removeSavedProduct, listSavedProducts };
