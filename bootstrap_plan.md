# Bootstrap Plan — MBQuickDemoMockBackend03

## In scope (this PR)

**Project**: A tiny Express mock backend that stands in for Okta/banking
identity for the Acme Bank iOS demo app. It serves exactly two endpoints
(`POST /api/login`, `GET /api/home`) backed by one fixture-data module, for
one hard-coded demo customer. There is no database, no real auth, no build
step — the whole point is that it clones and runs in under five minutes.

Because this repo's entire permanent scope IS these two endpoints (per
`docs/bootstrap.md` §5, pinned contract) and fixture data (there is no
larger "future app" behind this mock), the bootstrap ships the full
endpoint behavior rather than inert stubs — that behavior is small, fully
specified, and is the "Hello World" of a fixture server.

**Tech stack:**
- Node.js 20 LTS, Express 4, plain CommonJS JavaScript — no TypeScript, no
  build/transpile step, for reproducibility on a fresh clone.
- Jest + supertest, app exported without `listen()` so tests run in-process.
- No DB/ORM/cache/external service — fixtures live in one module.

**Directory structure:**
```
src/
  app.js            # builds and exports the Express app (no listen)
  server.js         # only place that calls listen; reads PORT (default 3000)
  routes/
    login.js        # POST /api/login
    home.js         # GET  /api/home
  data/
    fixtures.js      # customer, credentials, token, accounts, transactions
  lib/
    errors.js         # { "error": "<message>" } helper + status
tests/
  smoke.test.js
openapi.yaml          # OpenAPI 3.0, both endpoints, examples match fixtures
README.md
package.json
.github/workflows/ci.yml
docs/bootstrap.md     # already present — the spec this PR implements
CLAUDE.md / AGENT.md
.gitignore
```

**Run locally:** `npm install && npm start` → serves on `http://localhost:3000`.
**Run tests:** `npm test` (Jest + supertest, in-process, no server needed).

**Definition of "Hello World" here:** `GET /api/home` (bearer
`mock-token-cust-1002`) returns the fixed customer/accounts/transactions
payload; an unknown route returns `{ "error": "..." }` as JSON (proven by
the one smoke test). `npm start` boots the server on `PORT`.

## Out of scope — deferred to future work

- Real Okta / OIDC integration, JWTs, refresh tokens, password hashing
- Account lockout, rate limiting
- Multiple customers, sign-up, password reset, profile editing
- Logout endpoint (client-side token discard only, per spec)
- Pagination, per-account transaction endpoints, account/transaction detail
  endpoints, transfers, payments, search, notifications
- Any database, ORM, cache, or external service
