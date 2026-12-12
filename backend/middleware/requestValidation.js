// Chain of Responsibility links: each handler either stops the request with a
// response or passes it on. They run after protect and authorize.
const OBJECT_ID = /^[a-f\d]{24}$/i;
const invalid = (res, errors) => res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Please check the submitted values.', errors });

function requireObjectIdParam(name, code) {
  return (req, res, next) => {
    if (OBJECT_ID.test(req.params[name] || '')) return next();
    return res.status(400).json({ code, message: 'Enter a valid ID.' });
  };
}

function requireEmptyBody(req, res, next) {
  const body = req.body;
  const empty = body === undefined || (body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0);
  if (empty) return next();
  return invalid(res, { _form: 'This request does not accept a body.' });
}

function rejectQuery(req, res, next) {
  if (!Object.keys(req.query).length) return next();
  return invalid(res, { _form: 'Query parameters are not supported here.' });
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  return next();
}

module.exports = { requireObjectIdParam, requireEmptyBody, rejectQuery, noStore };
