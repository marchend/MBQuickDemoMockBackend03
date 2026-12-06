const express = require('express');
const { findByUsername } = require('../data/fixtures');
const { sendError } = require('../lib/errors');

const router = express.Router();

// A field counts as supplied only when it is present and not an empty string.
// No trimming here: " " is a (bad) password, not a missing one.
function isBlank(value) {
  return value === undefined || value === null || value === '';
}

// POST /api/login — checked in order: missing/empty fields (400), THEN
// username/password mismatch (401), per docs/bootstrap.md §5.1. The ordering
// matters: an unknown username sent with no password is a 400, not a 401.
// Username is matched case-insensitively and whitespace-trimmed (inside the
// fixture lookup); the password is matched exactly — never trimmed, never
// case-folded. Every credential, token and name value comes from the fixture
// module; this file holds none of them.
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};

  if (isBlank(username) || isBlank(password)) {
    return sendError(res, 400, 'Username and password are required.');
  }

  const user = findByUsername(username);

  if (!user || password !== user.password) {
    return sendError(res, 401, 'Incorrect username or password.');
  }

  return res.status(200).json({
    token: user.token,
    customerId: user.customerId,
    firstName: user.firstName,
  });
});

module.exports = router;
