// fixtures.js — THE single source of truth for the demo data.
// Routes look data up here; they never hard-code a response body.

const TOKEN = 'mock-token-cust-1002';

const credentials = {
  username: 'bankuser.one@acmebank.com',
  password: 'Password123',
};

const customer = {
  customerId: 'cust-1002',
  firstName: 'Bankuser',
  lastName: 'One',
  phone: '+1-647-555-0198',
  authProvider: 'Okta',
};

const accounts = [
  {
    accountId: 'acct-11',
    nickname: 'Everyday Chequing',
    type: 'CHEQUING',
    last4: '3310',
    balance: 1542.88,
    currency: 'CAD',
  },
  {
    accountId: 'acct-12',
    nickname: 'Rainy Day Savings',
    type: 'SAVINGS',
    last4: '7765',
    balance: 6120.00,
    currency: 'CAD',
  },
  {
    accountId: 'acct-13',
    nickname: 'Cashback Mastercard',
    type: 'CREDIT',
    last4: '4490',
    balance: -243.10,
    availableCredit: 4756.90,
  },
  {
    accountId: 'acct-14',
    nickname: 'TFSA Investment',
    type: 'INVESTMENT',
    last4: '8821',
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

module.exports = {
  TOKEN,
  credentials,
  customer,
  accounts,
  recentTransactions,
};
