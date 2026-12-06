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
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    sendError(res, 500, 'Internal server error');
  });

  return app;
}

module.exports = createApp();
