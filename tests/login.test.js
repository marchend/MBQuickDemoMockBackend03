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

  it('returns 400 for a whitespace-only username, exactly like an empty one', async () => {
    // The username is matched trimmed, so "   " carries no username at all and
    // must take the same 400 path as "". Pins the boundary deliberately: a 401
    // here would mean "" and "   " answer differently for no chosen reason.
    const res = await request(app)
      .post('/api/login')
      .send({ username: '   ', password: credentials.password });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Username and password are required.' });
  });

  it('returns 401 (not 400) for a whitespace-only password', async () => {
    // The mirror of the test above: the password is matched EXACTLY and is
    // never trimmed, so " " is a wrong password, not a missing one. This is
    // the half that must not move if the username rule is ever revisited.
    const res = await request(app)
      .post('/api/login')
      .send({ username: credentials.username, password: '   ' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Incorrect username or password.' });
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

  it('answers malformed JSON with a 400 JSON error, not a 500', async () => {
    // /api/login is the first endpoint that takes a body, so express.json()'s
    // SyntaxError became reachable here. It is a client mistake: the app must
    // answer 400 in the shared { error } shape rather than claiming an
    // internal server error.
    const res = await request(app)
      .post('/api/login')
      .set('Content-Type', 'application/json')
      .send('{"username": "bankuser.one@acmebank.com", "password":');

    expect(res.status).toBe(400);
    expect(res.status).not.toBe(500);
    expect(res.body).toEqual({ error: 'Malformed JSON request body.' });
  });
});
