# MBQuickDemoMockBackend03

A mock HTTP backend for the Acme Bank iOS demo app. It stands in for the
identity and banking tiers with fixture data for **one** hard-coded demo
customer — no database, no real auth, no external services. See
`docs/bootstrap.md` for the full brief and `openapi.yaml` for the pinned
API contract. Validate `openapi.yaml` with `npm run lint:contract`.

## Prerequisites

- Node.js 20 LTS

## Install

```bash
npm install
```

## Run

```bash
npm start
```

Serves on `http://localhost:3000` by default (override with `PORT`).

## Test

```bash
npm test
```

Runs the Jest + supertest suite in-process — no server needs to be running.

## Validate the contract

```bash
npm run lint:contract
```

Lints `openapi.yaml` as an OpenAPI 3.0 document with a pinned `@redocly/cli`
(fetched via `npx`, so it stays off the install path for `npm start` and
`npm test`). It also runs as the last step of `npm run lint` and in CI on
every PR into `develop` — the Jest suite pins the contract's *values* against
`src/data/fixtures.js`, this validates the *document*.

## Demo credentials

- Username: `bankuser.one@acmebank.com`
- Password: `Password123`

## Project layout notes

`src/app.js` builds and exports the Express app (middleware, routes, error
handling) without ever calling `listen()` — that's what lets the test suite
drive it in-process via supertest with no real socket bound. `src/server.js`
is the only file that calls `listen()`; it reads `PORT` (default `3000`) and
is the entry point `npm start` runs.

## Try it with curl

**Login (success):**
```bash
curl -i -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username": "bankuser.one@acmebank.com", "password": "Password123"}'
```

**Login — 400 missing fields:**
```bash
curl -i -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{}'
```

**Login — 401 wrong password:**
```bash
curl -i -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username": "bankuser.one@acmebank.com", "password": "wrong"}'
```

**Home (success):**
```bash
curl -i http://localhost:3000/api/home \
  -H 'Authorization: Bearer mock-token-cust-1002'
```

The scheme name is matched case-insensitively (RFC 7235 §2.1), so
`bearer <token>` works too — a lowercase curl typo reads as the header
mistake it is instead of an auth failure. The token itself is matched
exactly.

**Home — 401 unauthorized** (missing, malformed and unknown tokens all return
`{"error":"Unauthorized"}`):
```bash
curl -i http://localhost:3000/api/home
curl -i http://localhost:3000/api/home -H 'Authorization: mock-token-cust-1002'
curl -i http://localhost:3000/api/home -H 'Authorization: Bearer nope'
```

## Changing the demo data

Every value `GET /api/home` returns lives in `src/data/fixtures.js` — the
routes hold no literal response body. Edit a balance there, restart
`npm start`, and the app shows the new number. Keep the examples in
`openapi.yaml` in step: `npm test` fails if the two copies drift.

## What's deferred

Real Okta/OIDC, JWTs, password hashing, account lockout, rate limiting,
multiple customers, sign-up/password-reset/profile editing, a logout
endpoint, pagination, transfers/payments/search/notifications, and any
database/ORM/cache. See `docs/bootstrap.md` §9.
