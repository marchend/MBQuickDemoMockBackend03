const express = require('express');
const { findByUsername } = require('../data/fixtures');
const { sendError } = require('../lib/errors');

const router = express.Router();

// Presence is judged by each field's OWN match rule, which is why these are
// two functions and not one.
//
// The password is matched exactly, so it is never trimmed: " " is a (bad)
// password and " Password123 " is a wrong one — both are 401s, not 400s.
function isBlankPassword(value) {
  return value === undefined || value === null || value === '';
}

// The username is matched whitespace-trimmed (docs/bootstrap.md §5.1), so its
// presence is judged on that same trimmed form: "   " carries no username at
// all and takes the 400 path exactly like "". Deliberate — without this, "" is
// a 400 while "   " is a 401, which is a boundary nobody chose. A non-string
// value (e.g. 42) is still a supplied-but-wrong username and falls through to
// the lookup, which answers 401.
function isBlankUsername(value) {
  if (typeof value === 'string') {
    return value.trim() === '';
  }
  return value === undefined || value === null;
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

  if (isBlankUsername(username) || isBlankPassword(password)) {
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
