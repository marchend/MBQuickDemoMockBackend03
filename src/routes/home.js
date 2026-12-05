const express = require('express');
const { TOKEN, customer, accounts, recentTransactions } = require('../data/fixtures');
const { sendError } = require('../lib/errors');

const router = express.Router();

// GET /api/home — requires `Authorization: Bearer mock-token-cust-1002`.
router.get('/home', (req, res) => {
  const authHeader = req.get('Authorization') || '';
  const match = /^Bearer\s+(.+)$/.exec(authHeader);
  const token = match ? match[1] : null;

  if (!token || token !== TOKEN) {
    return sendError(res, 401, 'Unauthorized');
  }

  return res.status(200).json({
    customer,
    accounts,
    recentTransactions,
  });
});

module.exports = router;
