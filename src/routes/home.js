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
// Every token in the fixture map resolves to a customerId that has an entry
// here — tests/fixtures.test.js pins that invariant, so there is no
// "authenticated customer with no data" case to branch on.
router.get('/home', requireBearerToken, (req, res) =>
  res.status(200).json(homeByCustomerId[req.customerId]));

module.exports = router;
