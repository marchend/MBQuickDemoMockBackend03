// server.js — the ONLY place that calls listen(). Reads PORT, default 3000.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`MBQuickDemoMockBackend03 listening on port ${PORT}`);
});
