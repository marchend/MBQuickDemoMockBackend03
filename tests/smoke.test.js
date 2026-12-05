const request = require('supertest');
const app = require('../src/app');

describe('smoke test', () => {
  it('returns a JSON error for an unknown route', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
