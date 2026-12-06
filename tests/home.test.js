// home.test.js — request-level coverage for GET /api/home. docs/bootstrap.md
// §5 pins a 401 for a missing, MALFORMED or unknown token, and a 200 payload
// of { customer, accounts[4], recentTransactions[5] } served straight from the
// fixture module (never a hard-coded body).
//
// The field NAMES are pinned too (brief §5.2): the iOS Landing screen decodes
// `name` / `maskedNumber` / `phoneNumber`, so a rename in the fixture module
// would silently blank the screen. The key-set assertions below are what
// catch that — comparing the body to the fixtures alone cannot.
const request = require('supertest');
const app = require('../src/app');
const {
  TOKEN,
  customer,
  accounts,
  recentTransactions,
} = require('../src/data/fixtures');

const UNAUTHORIZED = { error: 'Unauthorized' };

function getHome(authorization) {
  const req = request(app).get('/api/home');
  return authorization === undefined ? req : req.set('Authorization', authorization);
}

describe('GET /api/home', () => {
  it('returns the home payload for a valid bearer token', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ customer, accounts, recentTransactions });
    expect(Object.keys(res.body).sort()).toEqual([
      'accounts',
      'customer',
      'recentTransactions',
    ]);
    expect(res.body.accounts).toHaveLength(4);
    expect(res.body.recentTransactions).toHaveLength(5);
  });

  it('serves the customer under the field names pinned in §5.2', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    expect(res.body.customer).toEqual({
      customerId: 'cust-1002',
      firstName: 'Bankuser',
      lastName: 'One',
      phoneNumber: '+1-647-555-0198',
      authProvider: 'Okta',
    });
  });

  it('serves the four accounts in the pinned order, with the pinned field names', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    expect(res.body.accounts.map((a) => a.accountId)).toEqual([
      'acct-11',
      'acct-12',
      'acct-13',
      'acct-14',
    ]);
    expect(res.body.accounts.map((a) => a.type)).toEqual([
      'CHEQUING',
      'SAVINGS',
      'CREDIT',
      'INVESTMENT',
    ]);

    // Non-credit accounts carry a currency code; the CREDIT account carries
    // its available credit instead (§4.2 shows "$4,756.90 available").
    res.body.accounts.forEach((account) => {
      const expectedKeys =
        account.type === 'CREDIT'
          ? ['accountId', 'availableCredit', 'balance', 'maskedNumber', 'name', 'type']
          : ['accountId', 'balance', 'currency', 'maskedNumber', 'name', 'type'];
      expect(Object.keys(account).sort()).toEqual(expectedKeys);
    });

    expect(res.body.accounts[2]).toEqual({
      accountId: 'acct-13',
      name: 'Cashback Mastercard',
      type: 'CREDIT',
      maskedNumber: '4490',
      balance: -243.1,
      availableCredit: 4756.9,
    });
  });

  it('serves the five transactions in the pinned order, with the pinned field names', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    expect(res.body.recentTransactions.map((t) => t.transactionId)).toEqual([
      'txn-105',
      'txn-104',
      'txn-103',
      'txn-102',
      'txn-101',
    ]);

    res.body.recentTransactions.forEach((txn) => {
      expect(Object.keys(txn).sort()).toEqual([
        'amount',
        'description',
        'postedDate',
        'transactionId',
      ]);
    });
  });

  it('types every money value as a JSON number', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    // res.text is the raw JSON: a quoted money value would still parse into a
    // JS number-looking string, so check the wire format too.
    expect(res.text).toContain('"balance":1542.88');
    expect(res.text).toContain('"availableCredit":4756.9');
    expect(res.text).toContain('"amount":-148.22');

    res.body.accounts.forEach((account) => {
      expect(typeof account.balance).toBe('number');
      if ('availableCredit' in account) {
        expect(typeof account.availableCredit).toBe('number');
      }
    });
    res.body.recentTransactions.forEach((txn) => {
      expect(typeof txn.amount).toBe('number');
    });
  });

  it('serves postedDate as a 10-character yyyy-MM-dd string, not a timestamp', async () => {
    const res = await getHome(`Bearer ${TOKEN}`);

    res.body.recentTransactions.forEach((txn) => {
      expect(typeof txn.postedDate).toBe('string');
      expect(txn.postedDate).toHaveLength(10);
      expect(txn.postedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const res = await getHome(undefined);

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for a Bearer header with no token', async () => {
    const res = await getHome('Bearer');

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for a Bearer header whose token is only whitespace', async () => {
    const res = await getHome('Bearer    ');

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for the wrong auth scheme', async () => {
    const res = await getHome(`Basic ${TOKEN}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for a bare token with no scheme', async () => {
    const res = await getHome(TOKEN);

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for an unknown token', async () => {
    const res = await getHome('Bearer not-the-token');

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('returns 401 for a token that names an inherited Object property', async () => {
    // A plain `map[token]` lookup would resolve "constructor" to a truthy
    // value and let this through; the guard must only honour own properties.
    const res = await getHome('Bearer constructor');

    expect(res.status).toBe(401);
    expect(res.body).toEqual(UNAUTHORIZED);
  });

  it('never leaks a hint about which of the 401 cases was hit', async () => {
    const bodies = await Promise.all(
      [undefined, 'Bearer', `Basic ${TOKEN}`, 'Bearer nope'].map(async (header) => {
        const res = await getHome(header);
        return res.body;
      })
    );

    bodies.forEach((body) => expect(body).toEqual(UNAUTHORIZED));
  });

  it('falls through to the JSON 404 handler when the token resolves to a customer with no data', async () => {
    jest.resetModules();
    jest.doMock('../src/data/fixtures', () => ({
      ...jest.requireActual('../src/data/fixtures'),
      homeByCustomerId: Object.create(null),
    }));

    // eslint-disable-next-line global-require
    const appWithoutHomeData = require('../src/app');
    const res = await request(appWithoutHomeData)
      .get('/api/home')
      .set('Authorization', `Bearer ${TOKEN}`);

    jest.dontMock('../src/data/fixtures');
    jest.resetModules();

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
