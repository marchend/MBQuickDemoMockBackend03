# MBQuickDemoMockBackend03

## Overview

A mock HTTP backend for the Acme Bank iOS demo app. It stands in for the
identity and banking tiers (Acme's real Okta procurement won't be ready in
time) by serving two fixed endpoints — login and a home-screen data feed —
from one fixture-data module, for a single hard-coded demo customer. This
repo serves; it does not consume anything.

## Tech stack

- Node.js 20 LTS, Express 4, plain CommonJS — no TypeScript, no build step
- Jest + supertest — app exported without `listen()`, tests run in-process
- No database, ORM, cache, or external service

## Run locally

```bash
npm install
npm start      # serves on PORT, default 3000
```

## Run tests

```bash
npm test
```

## Validate the contract

```bash
npm run lint:contract   # pinned @redocly/cli, fetched via npx
```

Lints `openapi.yaml` as an OpenAPI 3.0 document. It also runs as the last
step of `npm run lint`, and in CI on every PR into `develop`
(`.github/workflows/contract-lint.yml`), so an invalid contract fails a check
rather than relying on someone remembering the command. The Jest suite only
pins the contract's *values* against `src/data/fixtures.js`; this is the only
check that validates the *document*.

## Directory structure

```
src/
  app.js            # builds and exports the Express app (no listen)
  server.js         # only place that calls listen; reads PORT
  routes/
    login.js        # POST /api/login
    home.js         # GET  /api/home
  middleware/
    auth.js         # Bearer guard: token -> req.customerId, else 401
  data/
    fixtures.js      # single source of truth: customer, accounts, transactions
  lib/
    errors.js         # { "error": "<message>" } helper
tests/
  smoke.test.js
  login.test.js
  home.test.js
  fixtures.test.js  # also pins openapi.yaml examples to the fixtures
openapi.yaml          # OpenAPI 3.0 contract — source of truth for iOS codegen
```

## Response-shape conventions

- Field names on `GET /api/home` are pinned by the brief §5.2: customer
  `phoneNumber`; accounts `accountId`, `name`, `type`, `maskedNumber`,
  `balance`, plus `currency` (non-credit) or `availableCredit` (CREDIT).
  The iOS app decodes those names — renaming one blanks the Landing screen.
- Money is always a JSON number; `postedDate` is date-only `yyyy-MM-dd`.
- `openapi.yaml` examples must match `src/data/fixtures.js` field for field;
  `tests/fixtures.test.js` fails the suite when they drift.

## Planned architecture

- `POST /api/login`, `GET /api/home` — fixed fixture-backed endpoints
  (implemented in this PR)
- `openapi.yaml` contract describing both endpoints with examples matching
  the fixtures exactly (implemented in this PR)
- Fixture data module as sole source of truth for the demo customer,
  accounts, and transactions (implemented in this PR)
- Real Okta/OIDC, JWTs, refresh tokens, password hashing, account lockout,
  rate limiting (deferred — future PR, likely never for this mock repo per
  the brief)
- Multiple customers, sign-up, password reset, profile editing (deferred —
  future PR)
- Logout endpoint — not planned; logout is a client-side token discard
- Pagination, per-account/transaction detail endpoints, transfers,
  payments, search, notifications (deferred — future PR)
- Any database, ORM, cache, or external service (deferred — future PR)

## Deferred work

- Real Okta/OIDC integration, JWTs, refresh tokens, password hashing
- Account lockout, rate limiting
- Multiple customers, sign-up, password reset, profile editing
- Logout endpoint (explicitly out of scope — client discards token)
- Pagination, per-account transaction endpoints, account/transaction detail
  endpoints, transfers, payments, search, notifications
- Any database, ORM, cache, or external service

## Git Workflow

> **Default PR target branch: `develop`.** Every feature/refactor/docs PR
> opens against `develop`. PRs are only opened against `qa`, `uat`, or
> `main` for explicit promotion PRs.

**Branch model (`develop` → `qa` → `uat` → `main`):**

| Branch  | Role                                 | Receives PRs from              | Promotes to |
|---------|--------------------------------------|---------------------------------|-------------|
| develop | Default integration branch           | feature branches                | qa          |
| qa      | First quality gate                   | develop (promotion PR)          | uat         |
| uat     | Pre-prod acceptance                  | qa (promotion PR)               | main        |
| main    | Production / release tags            | uat (promotion PR)              | tagged only |

All feature PRs MUST target `develop`. Never open a feature PR against
`qa`, `uat`, or `main`. Promotions happen via dedicated promotion PRs.
