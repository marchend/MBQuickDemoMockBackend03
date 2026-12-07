// fixtures.test.js — guards the single source-of-truth data module against
// accidental literal/typo drift. Every route built in later PRs reads from
// this module, so if these values are wrong, every endpoint is wrong too.
//
// It also pins the OTHER hand-maintained copy of the same data: the examples
// in openapi.yaml, which the iOS client generates its types from. Changing a
// balance in fixtures.js for a demo and forgetting openapi.yaml must fail the
// suite, not drift silently.
const fixtures = require('../src/data/fixtures');
const {
  readExample,
  readNode,
  HOME_200_EXAMPLE,
  LOGIN_REQUEST_EXAMPLE,
  LOGIN_200_EXAMPLE,
  HOME_200_SCHEMA,
  CUSTOMER_SCHEMA,
  ACCOUNT_SCHEMA,
  TRANSACTION_SCHEMA,
  ACCOUNT_PROPERTIES,
  TRANSACTION_PROPERTIES,
} = require('./helpers/openapi');

// Keys present on EVERY object in `objects` — the exact set the service
// guarantees, and therefore the exact set openapi.yaml must mark `required`.
function alwaysPresentKeys(objects) {
  const everyKey = [...new Set(objects.flatMap((obj) => Object.keys(obj)))];
  return everyKey
    .filter((key) => objects.every((obj) => obj[key] !== undefined))
    .sort();
}

describe('fixtures', () => {
  it('exports the demo credentials and token', () => {
    expect(fixtures.credentials).toEqual({
      username: 'bankuser.one@acmebank.com',
      password: 'Password123',
    });
    expect(fixtures.TOKEN).toBe('mock-token-cust-1002');
  });

  it('exports the demo customer profile', () => {
    expect(fixtures.customer).toEqual({
      customerId: 'cust-1002',
      firstName: 'Bankuser',
      lastName: 'One',
      phoneNumber: '+1-647-555-0198',
      authProvider: 'Okta',
    });
  });

  it('exports exactly 4 accounts, in the pinned order, with numeric money fields', () => {
    const { accounts } = fixtures;
    expect(Array.isArray(accounts)).toBe(true);
    expect(accounts).toHaveLength(4);
    expect(accounts.map((a) => a.accountId)).toEqual([
      'acct-11',
      'acct-12',
      'acct-13',
      'acct-14',
    ]);

    expect(accounts[0]).toEqual({
      accountId: 'acct-11',
      name: 'Everyday Chequing',
      type: 'CHEQUING',
      maskedNumber: '3310',
      balance: 1542.88,
      currency: 'CAD',
    });
    expect(accounts[1]).toEqual({
      accountId: 'acct-12',
      name: 'Rainy Day Savings',
      type: 'SAVINGS',
      maskedNumber: '7765',
      balance: 6120.0,
      currency: 'CAD',
    });
    expect(accounts[2]).toEqual({
      accountId: 'acct-13',
      name: 'Cashback Mastercard',
      type: 'CREDIT',
      maskedNumber: '4490',
      balance: -243.1,
      availableCredit: 4756.9,
    });
    expect(accounts[3]).toEqual({
      accountId: 'acct-14',
      name: 'TFSA Investment',
      type: 'INVESTMENT',
      maskedNumber: '8821',
      balance: 23410.55,
      currency: 'CAD',
    });

    accounts.forEach((account) => {
      expect(typeof account.balance).toBe('number');
      if (account.availableCredit !== undefined) {
        expect(typeof account.availableCredit).toBe('number');
      }
    });
  });

  it('exports exactly 5 transactions, in the pinned order, with numeric amounts and date-only postedDate', () => {
    const { recentTransactions } = fixtures;
    expect(Array.isArray(recentTransactions)).toBe(true);
    expect(recentTransactions).toHaveLength(5);
    expect(recentTransactions.map((t) => t.transactionId)).toEqual([
      'txn-105',
      'txn-104',
      'txn-103',
      'txn-102',
      'txn-101',
    ]);

    expect(recentTransactions).toEqual([
      { transactionId: 'txn-105', description: 'Toronto Hydro', amount: -148.22, postedDate: '2024-05-20' },
      { transactionId: 'txn-104', description: 'Payroll - Acme Corp', amount: 2750.0, postedDate: '2024-05-17' },
      { transactionId: 'txn-103', description: 'Loblaws', amount: -86.43, postedDate: '2024-05-15' },
      { transactionId: 'txn-102', description: 'Tim Hortons', amount: -4.75, postedDate: '2024-05-14' },
      { transactionId: 'txn-101', description: 'Transfer to Savings', amount: -500.0, postedDate: '2024-05-10' },
    ]);

    recentTransactions.forEach((txn) => {
      expect(typeof txn.amount).toBe('number');
      expect(txn.postedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('maps exactly one token to the demo customer, with no inherited keys', () => {
    const { tokenToCustomerId } = fixtures;

    expect(Object.keys(tokenToCustomerId)).toEqual([fixtures.TOKEN]);
    expect(tokenToCustomerId[fixtures.TOKEN]).toBe(fixtures.customer.customerId);
    // Null-prototype map: "constructor" must not resolve to anything.
    expect(Object.getPrototypeOf(tokenToCustomerId)).toBeNull();
  });

  it('keys the home payload by customerId so the route holds no literal body', () => {
    const { homeByCustomerId, customer, accounts, recentTransactions } = fixtures;

    expect(Object.keys(homeByCustomerId)).toEqual([customer.customerId]);
    expect(homeByCustomerId[customer.customerId]).toEqual({
      customer,
      accounts,
      recentTransactions,
    });
    expect(Object.getPrototypeOf(homeByCustomerId)).toBeNull();
  });

  it('gives every token-resolved customerId a home payload', () => {
    const { tokenToCustomerId, homeByCustomerId } = fixtures;

    // GET /api/home looks the body up with no "customer has no data" branch,
    // because the guard can only ever produce a customerId that appears in
    // this map. Adding a token without its home payload must fail here
    // rather than serve an empty 200.
    Object.keys(tokenToCustomerId).forEach((token) => {
      const customerId = tokenToCustomerId[token];
      expect(
        Object.prototype.hasOwnProperty.call(homeByCustomerId, customerId)
      ).toBe(true);
    });
  });
});

describe('findByUsername', () => {
  it('finds the demo user ignoring case and surrounding whitespace', () => {
    const expected = {
      username: fixtures.credentials.username,
      password: fixtures.credentials.password,
      token: fixtures.TOKEN,
      customerId: fixtures.customer.customerId,
      firstName: fixtures.customer.firstName,
    };

    expect(fixtures.findByUsername(fixtures.credentials.username)).toEqual(expected);
    expect(
      fixtures.findByUsername(`  ${fixtures.credentials.username.toUpperCase()}  `)
    ).toEqual(expected);
  });

  it('returns undefined for an unknown, blank, or non-string username', () => {
    expect(fixtures.findByUsername('someone.else@acmebank.com')).toBeUndefined();
    expect(fixtures.findByUsername('')).toBeUndefined();
    expect(fixtures.findByUsername('   ')).toBeUndefined();
    expect(fixtures.findByUsername(undefined)).toBeUndefined();
    expect(fixtures.findByUsername(42)).toBeUndefined();
  });
});

describe('openapi.yaml examples match the fixture module', () => {
  it('pins the /api/home 200 example to fixtures.js, field for field', () => {
    const example = readExample(HOME_200_EXAMPLE);

    // Guard the reader itself: a partial/empty parse must not pass quietly.
    expect(Object.keys(example).sort()).toEqual([
      'accounts',
      'customer',
      'recentTransactions',
    ]);

    expect(example.customer).toEqual(fixtures.customer);
    expect(example.accounts).toEqual(fixtures.accounts);
    expect(example.recentTransactions).toEqual(fixtures.recentTransactions);
  });

  it('pins the /api/login examples to the demo credentials and token', () => {
    expect(readExample(LOGIN_REQUEST_EXAMPLE)).toEqual({
      username: fixtures.credentials.username,
      password: fixtures.credentials.password,
    });

    expect(readExample(LOGIN_200_EXAMPLE)).toEqual({
      token: fixtures.TOKEN,
      customerId: fixtures.customer.customerId,
      firstName: fixtures.customer.firstName,
    });
  });
});

// The examples above pin the VALUES; these pin the TYPE ANNOTATIONS the iOS
// client actually generates from. A money field left as a bare `number` or an
// account `type` left as a bare `string` generates a weaker type than the
// service guarantees, and nothing else in the suite would notice.
describe('openapi.yaml schema annotations match the fixture value shapes', () => {
  const MONEY = { type: 'number', format: 'double' };

  it('annotates every money field as number/double', () => {
    expect(readNode([...ACCOUNT_PROPERTIES, 'balance'])).toEqual(MONEY);
    expect(readNode([...ACCOUNT_PROPERTIES, 'availableCredit'])).toEqual(MONEY);
    expect(readNode([...TRANSACTION_PROPERTIES, 'amount'])).toEqual(MONEY);
  });

  it('annotates postedDate as a date-only string, not a timestamp', () => {
    expect(readNode([...TRANSACTION_PROPERTIES, 'postedDate'])).toEqual({
      type: 'string',
      format: 'date',
    });
  });

  it('constrains the account type to the enum the fixtures actually use', () => {
    const accountType = readNode([...ACCOUNT_PROPERTIES, 'type']);

    expect(accountType.type).toBe('string');
    expect(accountType.enum).toEqual([
      'CHEQUING',
      'SAVINGS',
      'CREDIT',
      'INVESTMENT',
    ]);

    // A fixture type missing from the enum ships an iOS enum that cannot
    // decode the live /api/home response.
    fixtures.accounts.forEach((account) => {
      expect(accountType.enum).toContain(account.type);
    });
  });
});

// In OpenAPI every property is optional unless listed in `required`, so a
// schema without one generates `var balance: Double?` on the iOS side even
// though /api/home always sends it. These pin the required list to the set of
// fields the fixtures actually guarantee, derived from fixtures.js rather than
// restated, so adding a field to the data without declaring it fails here.
describe('openapi.yaml required lists match the fields the fixtures guarantee', () => {
  it('requires every Customer field', () => {
    expect(readNode(CUSTOMER_SCHEMA).required.sort()).toEqual(
      alwaysPresentKeys([fixtures.customer])
    );
  });

  it('requires every Account field the fixtures always send, and no more', () => {
    const required = readNode(ACCOUNT_SCHEMA).required;

    expect(required.slice().sort()).toEqual(alwaysPresentKeys(fixtures.accounts));

    // currency is absent on the CREDIT account and availableCredit on the
    // other three: marking either required would generate a non-optional
    // Swift property the live response cannot always fill.
    expect(required).not.toContain('currency');
    expect(required).not.toContain('availableCredit');
  });

  it('requires every Transaction field', () => {
    expect(readNode(TRANSACTION_SCHEMA).required.sort()).toEqual(
      alwaysPresentKeys(fixtures.recentTransactions)
    );
  });

  it('requires all three top-level keys of the /api/home 200 body', () => {
    expect(readNode(HOME_200_SCHEMA).required.sort()).toEqual([
      'accounts',
      'customer',
      'recentTransactions',
    ]);
  });
});
