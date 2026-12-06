// errors.js — shared helper so every error response has the same shape:
// { "error": "<message>" } with the right HTTP status. Never let Express's
// default HTML error pages leak through.

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

module.exports = { sendError };
