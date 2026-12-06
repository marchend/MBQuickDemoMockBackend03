// login.test.js — request-level coverage for POST /api/login. The behaviour
// pinned in docs/bootstrap.md §5 is easy to regress silently: 400 is checked
// BEFORE 401, the username is matched case-insensitively and trimmed, and the
// password is matched exactly.
const request = require('supertest');
const app = require('../src/app');
const { credentials, customer, TOKEN } = require('../src/data/fixtures');

describe('POST /api/login', () => {
  it('returns the token and customer summary for the demo credentials', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: credentials.username, password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: TOKEN,
      customerId: customer.customerId,
      firstName: customer.firstName,
    });
  });

  it('matches the username case-insensitively and whitespace-trimmed', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: ' BankUser.One@AcmeBank.com ', password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBe(TOKEN);
  });

  it('accepts an all-uppercase, whitespace-padded username', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: `  ${credentials.username.toUpperCase()}  `,
        password: credentials.password,
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: TOKEN,
      customerId: customer.customerId,
      firstName: customer.firstName,
    });
  });

  it('never trims the password — a padded password is a 401', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: credentials.username, password: ` ${credentials.password} ` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Incorrect username or password.' });
  });

  it('matches the password exactly — wrong case is a 401', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: credentials.username, password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Incorrect username or password.' });
  });

  it('returns 401 for an unknown username', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: 'someone.else@acmebank.com', password: credentials.password });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Incorrect username or password.' });
  });

  it('returns 400 for a missing password', async () => {
    const res = await request(app).post('/api/login').send({ username: credentials.username });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('returns 400 for a missing username', async () => {
    const res = await request(app).post('/api/login').send({ password: credentials.password });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('returns 400 for an empty-string username', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: '', password: credentials.password });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('returns 400 for an empty-string password', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ username: credentials.username, password: '' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('returns 400 (not 401) when both fields are missing', async () => {
    const res = await request(app).post('/api/login').send({});

    expect(res.status).toBe(400);
    expect(res.status).not.toBe(401);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('checks the 400 case before the 401 case', async () => {
    // Username is wrong AND the password is absent: the missing-field error
    // must win, otherwise the ordering pinned in §5 has regressed.
    const res = await request(app)
      .post('/api/login')
      .send({ username: 'someone.else@acmebank.com' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });
});
