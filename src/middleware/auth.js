// auth.js — bearer-token guard for the fixture-backed endpoints.
//
// Brief §5.2 pins one behaviour for GET /api/home: a missing, malformed or
// unknown token is a 401 `{ "error": "Unauthorized" }` — the same body every
// time, so a caller cannot tell the three apart. There is no expiry, refresh
// or session store (§5.1, §6); the token is a fixed opaque string resolved
// against the static map in the fixture module.
const { tokenToCustomerId } = require('../data/fixtures');
const { sendError } = require('../lib/errors');

// "Bearer" + at least one whitespace + at least one non-whitespace char.
// `Bearer` alone, `Bearer   `, `Basic <token>` and a bare token all miss.
//
// The scheme match is case-insensitive (`/i`) because RFC 7235 §2.1 makes
// auth scheme names case-insensitive: `bearer <token>` is the same request
// as `Bearer <token>`, and 401-ing it would read as an auth failure rather
// than the header typo it is. The TOKEN itself is still matched exactly.
const BEARER_HEADER = /^Bearer\s+(\S.*)$/i;

function requireBearerToken(req, res, next) {
  const header = req.get('Authorization') || '';
  const match = BEARER_HEADER.exec(header);
  const token = match ? match[1].trim() : null;

  // Own-property lookup only: a plain `map[token]` would resolve inherited
  // keys ("constructor", "toString") to truthy values and authorize them.
  const customerId =
    token && Object.prototype.hasOwnProperty.call(tokenToCustomerId, token)
      ? tokenToCustomerId[token]
      : null;

  if (!customerId) {
    return sendError(res, 401, 'Unauthorized');
  }

  req.customerId = customerId;
  return next();
}

module.exports = { requireBearerToken };
