const express = require('express');
const { homeByCustomerId } = require('../data/fixtures');
const { requireBearerToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/home — guarded by `Authorization: Bearer <token>`; the guard
// resolves the token to `req.customerId` or answers 401 itself.
//
// The body is looked up in the fixture module and serialized as-is: no
// literal data, no sorting, no reshaping, so both arrays keep their pinned
// §5.2 order and editing a fixture value changes the response on restart.
router.get('/home', requireBearerToken, (req, res, next) => {
  const home = Object.prototype.hasOwnProperty.call(homeByCustomerId, req.customerId)
    ? homeByCustomerId[req.customerId]
    : null;

  if (!home) {
    // An authenticated customer with no fixture data: fall through to the
    // app's JSON 404 handler rather than invent an empty payload.
    return next();
  }

  return res.status(200).json(home);
});

module.exports = router;
