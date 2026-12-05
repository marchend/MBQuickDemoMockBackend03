const express = require('express');
const { credentials, customer, TOKEN } = require('../data/fixtures');
const { sendError } = require('../lib/errors');

const router = express.Router();

// POST /api/login — checked in order: missing fields (400), then
// username/password mismatch (401). Username matched case-insensitively
// and whitespace-trimmed; password matched exactly.
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return sendError(res, 400, 'Username and password are required.');
  }

  const normalizedUsername = String(username).trim().toLowerCase();
  const expectedUsername = credentials.username.trim().toLowerCase();

  if (normalizedUsername !== expectedUsername || password !== credentials.password) {
    return sendError(res, 401, 'Incorrect username or password.');
  }

  return res.status(200).json({
    token: TOKEN,
    customerId: customer.customerId,
    firstName: customer.firstName,
  });
});

module.exports = router;
