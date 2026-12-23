# DevHub API

A backend service where developers register, publish articles, keep a tagged library of useful
resources, and share short links, with a GitHub activity feed.

## Stack

- **Node.js 24+** (ES modules, built-in TypeScript stripping for the generated Prisma client)
- **Express 5** with a layered architecture
- **PostgreSQL 16** + **Prisma 7** (driver adapter `@prisma/adapter-pg`, migrations)
- **Redis 7** (cache-aside, idempotency keys, link lookup cache)
- **JWT** access/refresh tokens (bcrypt password hashing, SHA-256-hashed refresh tokens, atomic rotation with reuse detection)
- **Zod** for input validation, **Pino** for structured logs, **Helmet** for headers
- **Vitest** + **Supertest** for unit and integration tests
- **Nginx** + **Docker Compose** for deployment, **GitHub Actions** for CI

## Architecture

```
client
  │
  ▼
nginx ── reverse proxy, forwards X-Forwarded-For
  │
  ▼
Express app (src/app.js)
  ├─ request id + logging (pino-http)
  ├─ helmet, cors, rate limiting
  ├─ webhooks           raw body, HMAC verified
  ├─ express.json       10 kb limit
  ├─ routes             src/<feature>/<feature>.routes.js
  │    ├─ validate      Zod schemas
  │    ├─ authenticate  JWT access token
  │    ├─ idempotency   Redis-backed Idempotency-Key
  │    └─ controller    HTTP only: read req, call service, send res
  │         └─ service  business rules, throws domain errors
  │              └─ repository  Prisma / pg queries
  ├─ /live              database health
  └─ errorHandler       one JSON error shape for everything
        │
        ├── PostgreSQL (users, articles, resources, short_links, refresh_tokens)
        └── Redis     (cache, idempotency, link lookups)
```

`src/app.js` only exports the app; `src/server.js` is the file that calls `listen`, so tests can
mount the app with Supertest without opening a port.

## Quick start (Docker Compose)

```bash
cp .env.example .env      # fill in DB_PASSWORD, JWT secrets
docker compose up --build
curl -i http://localhost:8080/health
```

That starts four containers: `db`, `redis`, `app` (runs `prisma migrate deploy` on boot) and
`nginx` on port `8080`. Data lives in the `pgdata` volume; `docker compose down -v` wipes it.

## Local development

```bash
cp .env.example .env
npm install
npm run db:up               # Postgres + Redis only (docker-compose.dev.yml)
npx prisma migrate deploy   # create the schema
npm run dev                 # nodemon, http://localhost:3000
npx prisma db seed          # optional sample user
```

## Environment variables

Copy `.env.example` and set every value:

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `development`, `test` or `production` |
| `PORT` | no | defaults to `3000` |
| `BASE_URL` | no | used to build `shortUrl` |
| `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME` | yes | `pg` pool connection |
| `DATABASE_URL` | yes | Prisma connection string |
| `REDIS_URL` | no | defaults to `redis://localhost:6379` |
| `CACHE_TTL_SECONDS` | no | default `300` |
| `JWT_ACCESS_SECRET` | yes | at least 32 characters |
| `JWT_REFRESH_SECRET` | yes | at least 32 characters, different from the access secret |
| `GITHUB_TOKEN`, `GITHUB_USERNAME` | no | public-repo fine-grained PAT; raises the rate limit to 5,000/h |
| `GITHUB_WEBHOOK_SECRET` | no | HMAC secret for `/api/v1/webhooks/github` |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | no | global limiter, default 60s / 1000 |
| `LINK_CREATE_LIMIT`, `LOGIN_LIMIT` | no | per-route limits, default 10/min and 20/15min |
| `LOG_LEVEL` | no | pino level, default `info` |

`src/config/env.js` validates these at startup and exits with a readable message if one is wrong.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/users/register` | – | Create an account |
| POST | `/api/v1/users/login` | – | Access + refresh token pair |
| POST | `/api/v1/users/refresh-token` | – | Rotate the refresh token |
| POST | `/api/v1/users/logout` | – | Revoke one refresh token |
| POST | `/api/v1/users/logout-all` | yes | Revoke every session |
| GET | `/api/v1/users` | yes | List users |
| GET | `/api/v1/users/:id` | yes, owner | One user |
| PATCH | `/api/v1/users/:id` | yes, owner | Update user |
| DELETE | `/api/v1/users/:id` | yes, owner | Delete user |
| POST | `/api/v1/articles` | yes | Create a draft (`Idempotency-Key` supported) |
| GET | `/api/v1/articles` | optional | List published articles (+ own drafts), `?page&limit&search` |
| GET | `/api/v1/articles/:slug` | optional | One article |
| PATCH | `/api/v1/articles/:slug` | yes, owner | Update article |
| DELETE | `/api/v1/articles/:slug` | yes, owner | Delete article |
| POST | `/api/v1/resources` | yes | Add a resource (`Idempotency-Key` supported) |
| GET | `/api/v1/resources` | yes | List own resources, `?page&limit&search&tags` |
| DELETE | `/api/v1/resources/:id` | yes, owner | Delete resource |
| POST | `/api/v1/links` | yes | Create a short link (`Idempotency-Key` supported), `?expiresInDays` |
| GET | `/:code` | – | `302` redirect, counts the click, `410` when expired |
| GET | `/api/v1/github/activity` | yes | Cached public events, `?username` |
| POST | `/api/v1/webhooks/github` | signature | HMAC-SHA256 verified webhook |
| GET | `/health` | – | Liveness |
| GET | `/live` | – | Liveness + database check |

Every response carries `X-Request-Id`; send your own to have it echoed and used in the logs.
Errors are always `{ "error": "…", "requestId": "…" }`.

## Tests

```bash
npm test                      # unit + integration; starts test services if needed
npm run test:watch            # same environment, watch mode
npm run test:up               # optional: start only the throwaway Postgres/Redis
npm run test:down             # stop them
```

`npm test` uses `docker-compose.test.yml` to bring up Postgres and Redis on dedicated host ports
(`55432` and `56379`) so it never conflicts with a development database on `5432`/`6379`, applies
migrations, and then runs Vitest. Set `CI=true` to skip that preparation when external services are
already provided.

Tests read the committed `.env.test` (throwaway credentials, Redis database 1, test-only JWT
secrets, high rate limits), and `tests/setup.js` refuses to run unless the database name is
`devhub_test`, so a test run can never touch development data.

## Lint

```bash
npm run lint                  # ESLint 10 flat config + Prettier
npm run lint:fix              # apply safe fixes
```

## Operations

- `GET /health` for liveness probes, `GET /live` for liveness + Postgres.
- Refresh tokens are stored as SHA-256 hashes and rotated atomically (consume old + insert new in one
  transaction). The `20261223000000_hash_refresh_tokens` migration revokes all legacy plaintext
  tokens, so clients must log in again after upgrading.
- Logs are JSON (pino) with `req.id` on every line; `pino-pretty` is used in development.
- `Idempotency-Key: <key>` on a create request replays the first response (`Idempotent-Replay: true`)
  instead of creating a duplicate. Requests with a key fail closed with `503` when Redis is
  unavailable, so retries can never bypass idempotency.
- CI (`.github/workflows/ci.yml`) runs on every push, every pull request and on demand. It runs
  `prisma migrate deploy`, `npm run lint` and `npm test` against throwaway Postgres and Redis
  service containers; newer pushes cancel superseded runs for the same ref.
