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
  ACCOUNT_PROPERTIES,
  TRANSACTION_PROPERTIES,
} = require('./helpers/openapi');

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
      phone: '+1-647-555-0198',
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
      nickname: 'Everyday Chequing',
      type: 'CHEQUING',
      last4: '3310',
      balance: 1542.88,
      currency: 'CAD',
    });
    expect(accounts[1]).toEqual({
      accountId: 'acct-12',
      nickname: 'Rainy Day Savings',
      type: 'SAVINGS',
      last4: '7765',
      balance: 6120.0,
      currency: 'CAD',
    });
    expect(accounts[2]).toEqual({
      accountId: 'acct-13',
      nickname: 'Cashback Mastercard',
      type: 'CREDIT',
      last4: '4490',
      balance: -243.1,
      availableCredit: 4756.9,
    });
    expect(accounts[3]).toEqual({
      accountId: 'acct-14',
      nickname: 'TFSA Investment',
      type: 'INVESTMENT',
      last4: '8821',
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
