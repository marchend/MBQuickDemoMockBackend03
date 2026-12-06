// app.js — builds and EXPORTS the Express app. Never calls listen() here so
// tests can drive it in-process via supertest.
const express = require('express');
const loginRoute = require('./routes/login');
const homeRoute = require('./routes/home');
const { sendError } = require('./lib/errors');

function createApp() {
  const app = express();
  app.use(express.json());

  app.use('/api', loginRoute);
  app.use('/api', homeRoute);

  // 404 handler — JSON, never Express's HTML default.
  app.use((req, res) => {
    sendError(res, 404, 'Not found');
  });

  // Error handler — JSON, never Express's HTML default.
  //
  // A client error must not be reported as a server fault. express.json()
  // rejects an unparseable body with a SyntaxError carrying status 400 and
  // type 'entity.parse.failed'; discarding that status answered a fat-fingered
  // curl against /api/login with 500 "Internal server error". Any 4xx an
  // upstream middleware sets is honoured the same way; everything else — a
  // genuine bug in our code — stays a 500 with no internals leaked.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return sendError(res, 400, 'Malformed JSON request body.');
    }

    const status = Number(err && (err.status || err.statusCode));
    if (status >= 400 && status < 500) {
      return sendError(res, status, 'Bad request');
    }

    return sendError(res, 500, 'Internal server error');
  });

  return app;
}

module.exports = createApp();
