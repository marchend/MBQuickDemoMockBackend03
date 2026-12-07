// fixtures.js — THE single source of truth for the demo data.
// Routes look data up here; they never hard-code a response body.

const TOKEN = 'mock-token-cust-1002';

const credentials = {
  username: 'bankuser.one@acmebank.com',
  password: 'Password123',
};

// Field names below are the ones pinned in brief §5.2 (`name`,
// `maskedNumber`, `phoneNumber`); the two fields §5.2 leaves to us are the
// credit account's `availableCredit` and the non-credit `currency` code.
// `currency` stays `CAD`: the rest of the demo data is Canadian (+1-647,
// Toronto Hydro, Tim Hortons, Loblaws, a TFSA), and §4.2 puts these balances
// on the Landing screen in front of the committee.
// Change a value here and the endpoint changes — routes never hold a literal
// body.
const customer = {
  customerId: 'cust-1002',
  firstName: 'Bankuser',
  lastName: 'One',
  phoneNumber: '+1-647-555-0198',
  authProvider: 'Okta',
};

// Pinned order (§5.2): the app renders the array as it arrives, unsorted.
// The CREDIT account carries `availableCredit` instead of `currency`, because
// Landing shows "$4,756.90 available" under its balance (§4.2).
const accounts = [
  {
    accountId: 'acct-11',
    name: 'Everyday Chequing',
    type: 'CHEQUING',
    maskedNumber: '3310',
    balance: 1542.88,
    currency: 'CAD',
  },
  {
    accountId: 'acct-12',
    name: 'Rainy Day Savings',
    type: 'SAVINGS',
    maskedNumber: '7765',
    balance: 6120.00,
    currency: 'CAD',
  },
  {
    accountId: 'acct-13',
    name: 'Cashback Mastercard',
    type: 'CREDIT',
    maskedNumber: '4490',
    balance: -243.10,
    availableCredit: 4756.90,
  },
  {
    accountId: 'acct-14',
    name: 'TFSA Investment',
    type: 'INVESTMENT',
    maskedNumber: '8821',
    balance: 23410.55,
    currency: 'CAD',
  },
];

const recentTransactions = [
  { transactionId: 'txn-105', description: 'Toronto Hydro', amount: -148.22, postedDate: '2024-05-20' },
  { transactionId: 'txn-104', description: 'Payroll - Acme Corp', amount: 2750.00, postedDate: '2024-05-17' },
  { transactionId: 'txn-103', description: 'Loblaws', amount: -86.43, postedDate: '2024-05-15' },
  { transactionId: 'txn-102', description: 'Tim Hortons', amount: -4.75, postedDate: '2024-05-14' },
  { transactionId: 'txn-101', description: 'Transfer to Savings', amount: -500.00, postedDate: '2024-05-10' },
];

// The one demo user, composed from the constants above rather than restated,
// so each value still has exactly one literal in this file. Deliberately NOT
// exported: findByUsername() is the only seam callers need, so the password
// stays off this module's public surface. Routes read the record through that
// lookup instead of re-implementing the match rules.
const users = [
  {
    username: credentials.username,
    password: credentials.password,
    token: TOKEN,
    customerId: customer.customerId,
    firstName: customer.firstName,
  },
];

// Usernames match case-insensitively and whitespace-trimmed (brief §5.1).
// Passwords are deliberately NOT normalized anywhere: the caller compares
// them exactly, so a whitespace-padded password must never authenticate.
function normalizeUsername(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

// Returns the user record, or undefined when nothing matches. A blank or
// non-string username can never match a real record.
function findByUsername(username) {
  const needle = normalizeUsername(username);
  if (needle === '') {
    return undefined;
  }
  return users.find((user) => normalizeUsername(user.username) === needle);
}

// Static token → customerId map. The token is a fixed opaque string: no
// expiry, no refresh, no session store (§5.1, §6). `Object.create(null)` so a
// token like "constructor" or "toString" cannot resolve via Object.prototype.
const tokenToCustomerId = Object.assign(Object.create(null), {
  [TOKEN]: customer.customerId,
});

// The GET /api/home body, keyed by customerId, so the route looks the payload
// up instead of assembling one (§5.2 + AC6: edit a value here, restart, and
// the endpoint changes with no route code touched).
const homeByCustomerId = Object.assign(Object.create(null), {
  [customer.customerId]: {
    customer,
    accounts,
    recentTransactions,
  },
});

module.exports = {
  TOKEN,
  credentials,
  customer,
  accounts,
  recentTransactions,
  findByUsername,
  tokenToCustomerId,
  homeByCustomerId,
};
