# Bootstrap — MBQuickDemoMockBackend03

## What this repo is

The HTTP service the Acme Bank iOS demo app talks to. It is a **stand-in** for the identity and banking tiers: Acme's Okta procurement will not be finished in time for this slice, so the app signs in against a service we control. Nothing here talks to Okta. The screens carry Okta branding; this service just answers two endpoints with fixture data for one hard-coded demo customer.

This repo serves. It does not consume anything.

## Stack decisions (pinned by the brief, §6 — constraints, not suggestions)

- **Node.js 20 LTS, Express 4, plain CommonJS JavaScript.** No TypeScript, no build step, no transpiler. The reason is reproducibility: this has to come up on a laptop in a boardroom from a fresh clone.
- **No database, ORM, cache or external service.** All fixture data lives in **one module** so a single file is the source of truth for the demo data. Routes look data up; they never return a literal response body. The committee will ask us to change a balance in the service and watch it change in the app — that only works if there is exactly one place to change it.
- **No identity provider, no password hashing, no session store.** The token is a fixed opaque string.
- **Jest + supertest.** The app is exported **without listening** so tests drive it in-process.
- `npm start` serves on `PORT`, defaulting to `3000`.

## What the first runnable shell should include

```
src/
  app.js            # builds and EXPORTS the Express app — never calls listen
  server.js         # the only place that calls listen, reads PORT (default 3000)
  routes/
    login.js        # POST /api/login      (stubbed in the shell)
    home.js         # GET  /api/home       (stubbed in the shell)
  data/
    fixtures.js     # THE source of truth: customer, credentials, token, accounts, transactions
  lib/
    errors.js       # { "error": "<message>" } helper + status
tests/
  smoke.test.js
openapi.yaml        # repo root — OpenAPI 3.0, both endpoints
README.md
.github/workflows/ci.yml
```

- `express.json()` body parsing; all responses JSON with **camelCase** keys; money as a JSON **number**.
- A 404 handler and an error handler that both emit `{ "error": "..." }`, never Express's HTML default.
- `fixtures.js` seeded with the real demo data: `bankuser.one@acmebank.com` / `Password123`, `cust-1002`, Bankuser One, `+1-647-555-0198`, `authProvider: "Okta"`, token `mock-token-cust-1002`; the four accounts (`acct-11` Everyday Chequing CHEQUING 3310 1542.88; `acct-12` Rainy Day Savings SAVINGS 7765 6120.00; `acct-13` Cashback Mastercard CREDIT 4490 −243.10 with 4756.90 available credit; `acct-14` TFSA Investment INVESTMENT 8821 23410.55) and the five transactions (`txn-105` Toronto Hydro −148.22 2024-05-20; `txn-104` Payroll - Acme Corp 2750.00 2024-05-17; `txn-103` Loblaws −86.43 2024-05-15; `txn-102` Tim Hortons −4.75 2024-05-14; `txn-101` Transfer to Savings −500.00 2024-05-10), both arrays in that order.
- One smoke test that imports the exported app and asserts an unknown route returns a JSON error.
- CI workflow: `npm ci && npm test` on push and pull request.
- README that gets a new developer from clone to running in **under five minutes**: prerequisites, install, `npm start`, `npm test`, base URL, demo credentials, and `curl` examples for both endpoints including the 400 and 401 paths.

## Endpoints this repo serves (contract pinned in brief §5 — agreed; raise before changing)

**`POST /api/login`**
- Request `{ "username", "password" }`.
- `200` → `{ "token": "mock-token-cust-1002", "customerId": "cust-1002", "firstName": "Bankuser" }`.
- `401` → `{ "error": "Incorrect username or password." }`.
- `400` → `{ "error": "Username and password are required." }` — checked before the 401 case.
- Username matched **case-insensitively** and **whitespace-trimmed**; password matched **exactly**.

**`GET /api/home`**
- Header `Authorization: Bearer mock-token-cust-1002`.
- `401` → `{ "error": "Unauthorized" }` for a missing, malformed or unknown token.
- `200` → `{ customer, accounts[4], recentTransactions[5] }` per §5.2, arrays in the pinned order. The credit account carries its available credit; the others carry a currency code. `postedDate` is date-only `yyyy-MM-dd`, not a timestamp.

Both must be described in `openapi.yaml` at the repo root, OpenAPI 3.0, with examples matching the fixtures exactly — the iOS side generates against it rather than hand-writing types.

## Deferred / explicitly not built (§9)

Real Okta or OIDC, JWTs, refresh tokens, password hashing, account lockout, rate limiting. More than one customer, sign-up, password reset, profile editing. **No logout endpoint** — logging out is purely a client-side token discard, confirmed with the client. Pagination, per-account transaction endpoints, account or transaction detail endpoints, transfers, payments, search, notifications. Any database, ORM, cache or external service.