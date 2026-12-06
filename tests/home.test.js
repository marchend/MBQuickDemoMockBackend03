// home.test.js — request-level coverage for GET /api/home. docs/bootstrap.md
// §5 pins a 401 for a missing, MALFORMED or unknown token, and a 200 payload
// of { customer, accounts[4], recentTransactions[5] } served straight from the
// fixture module (never a hard-coded body).
const request = require('supertest');
const app = require('../src/app');
const { TOKEN, customer, accounts, recentTransactions } = require('../src/data/fixtures');

describe('GET /api/home', () => {
  it('returns the home payload for a valid bearer token', async () => {
    const res = await request(app).get('/api/home').set('Authorization', `Bearer ${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ customer, accounts, recentTransactions });
    expect(res.body.accounts).toHaveLength(4);
    expect(res.body.recentTransactions).toHaveLength(5);
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const res = await request(app).get('/api/home');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 for a Bearer header with no token', async () => {
    const res = await request(app).get('/api/home').set('Authorization', 'Bearer');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 for the wrong auth scheme', async () => {
    const res = await request(app).get('/api/home').set('Authorization', `Basic ${TOKEN}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 for a bare token with no scheme', async () => {
    const res = await request(app).get('/api/home').set('Authorization', TOKEN);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });

  it('returns 401 for an unknown token', async () => {
    const res = await request(app).get('/api/home').set('Authorization', 'Bearer not-the-token');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });
});
