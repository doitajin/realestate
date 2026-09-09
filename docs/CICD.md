# CI/CD

Two workflows live in `.github/workflows/`:

| Workflow | Trigger | Purpose |
| --- | --- | --- |
| `ci.yml` | push/PR to `master` | Quality gates: lint, typecheck, unit, integration, production build, E2E, Docker build |
| `deploy.yml` | push to `master`, `v*.*.*` tags, manual | Build + push image to GHCR, migrate, roll out to the VPS, health check |

Both use Node `22.22.2` and plain `npm` (the repo ships `package-lock.json`).

---

## 1. CI pipeline (`ci.yml`)

Six parallel jobs; all must pass before merge.

| Job | What it runs | Services |
| --- | --- | --- |
| `static` | `npm run typecheck`, `npm run lint` | — |
| `unit` | `npm run test:unit` (Vitest, mocked deps) | — |
| `integration` | `npm run test:int` | `postgis/postgis:16-3.4` |
| `build` | `npm run build`, asserts `.next/standalone/server.js` exists | — |
| `e2e` | `npm run seed`, `npm run test:e2e` (Playwright/Chromium) | `postgis/postgis:16-3.4` |
| `docker` | `docker build` (no push) | — |

Notes specific to this codebase:

- **PostGIS, not plain Postgres.** The schema uses `geography(Point, 4326)` for
  property coordinates, so the service image is `postgis/postgis:16-3.4`.
- **`DATABASE_URL`, not `DATABASE_URI`.** An earlier revision of this workflow
  used `DATABASE_URI` and the integration job silently ran without a database.
- **Schema creation.** `src/payload.config.ts` sets
  `push: NODE_ENV !== 'production' && PAYLOAD_DB_PUSH === 'true'`, so CI sets
  `PAYLOAD_DB_PUSH=true` and Payload pushes the schema on first boot. Production
  never pushes — see the migrator below.
- **Build env.** `src/lib/env.ts` throws on missing `DATABASE_URL` /
  `PAYLOAD_SECRET` (< 32 chars) *when `NODE_ENV=production`*, which is the case
  during `next build`. The `build` job supplies dummy values, mirroring the
  Dockerfile.
- **Playwright.** `playwright.config.ts` boots `npm run dev` as its web server
  (previously `pnpm dev`, which does not exist here) with a 180s startup
  timeout, because the first request compiles the entire Payload admin bundle.

---

## 2. Deployment (`deploy.yml`)

### Images

Two images are built from one Dockerfile on every push:

- `ghcr.io/doitajin/realestate:<sha>` — the **runtime** image (`runner` stage,
  Next.js standalone output).
- `ghcr.io/doitajin/realestate:<sha>-migrator` — a one-shot image built from the
  `builder` stage that runs `npm run payload -- migrate`.

The migrator is necessary because `output: 'standalone'` means the runtime image
contains only the traced server bundle — no Payload CLI, no `src/migrations`.
Migrations therefore run as their own container **on the server**, which is also
the only place with network access to the database.

### Sequence

1. Build + push both images to GHCR (BuildKit layer cache via `type=gha`).
2. SSH in, `docker login ghcr.io`, `docker compose pull`.
3. `docker run --rm --env-file .env.production <image>-migrator` — apply migrations.
4. `docker compose up -d --remove-orphans`.
5. Poll `/api/health` up to 30 × 5s. That route returns 200 only when Postgres
   answers `SELECT 1`, so it doubles as a DB connectivity check.

There is **no automatic rollback**. If the health check fails, redeploy the
previous commit SHA manually.

---

## 3. One-time setup

### GitHub secrets

Settings → Secrets and variables → Actions.

| Secret | Required | Description |
| --- | --- | --- |
| `SSH_HOST` | yes | VPS hostname or IP |
| `SSH_USER` | yes | SSH user (needs `docker` group access) |
| `SSH_PRIVATE_KEY` | yes | Ed25519 private key, full contents incl. header/footer |
| `GHCR_TOKEN` | yes | PAT with `read:packages` — used by the *server* to pull from GHCR. `GITHUB_TOKEN` cannot be used here; it is scoped to the runner. |
| `SSH_PORT` | no | Defaults to `22` |
| `APP_DIR` | no | Deploy directory, defaults to `/opt/realestate` |

`GITHUB_TOKEN` is used for pushing the image — it needs `packages: write`, which
the `image` job requests explicitly. No extra secret needed for that.

### GitHub variables (optional)

| Variable | Purpose |
| --- | --- |
| `HEALTH_URL` | Override the health endpoint (default `http://127.0.0.1:3000/api/health`) |

### Server preparation

```bash
sudo mkdir -p /opt/realestate
sudo chown "$USER" /opt/realestate
cd /opt/realestate

# Production env — never committed. Minimum required:
cat > .env.production <<'EOF'
DATABASE_URL=postgres://realestate:CHANGE_ME@postgres:5432/realestate
PAYLOAD_SECRET=CHANGE_ME_at_least_32_characters_long
SERVER_URL=https://your-domain.com
POSTGRES_PASSWORD=CHANGE_ME
REDIS_URL=redis://redis:6379
EOF
chmod 600 .env.production
```

`SERVER_URL` is resolved at runtime by `src/lib/runtimeEnv.ts`. Do **not** use
`NEXT_PUBLIC_SERVER_URL` — `NEXT_PUBLIC_*` values are frozen into the bundle at
build time.

Add the deploy key to `~/.ssh/authorized_keys`, and make sure Docker Engine +
the Compose v2 plugin are installed. `curl` is required for the health check.

### First deploy

Push to `master`, or trigger **Deploy** → *Run workflow*. To verify locally
first:

```bash
docker build --target runner -t realestate:test .
docker build --target migrator -t realestate:migrator .
```

---

## 4. Files touched

```
.github/workflows/ci.yml          rewritten — full quality gates
.github/workflows/deploy.yml      new — build/push/migrate/rollout
docker-compose.prod.yml           new — production compose (app + postgres + redis)
Dockerfile                        added `migrator` stage; copies .npmrc into deps
playwright.config.ts              `pnpm dev` -> `npm run dev`, 180s webServer timeout
```

If you use a managed Postgres and/or Redis, delete those services from
`docker-compose.prod.yml` and point `DATABASE_URL` / `REDIS_URL` at them in
`.env.production`. With no `REDIS_URL`, `src/lib/rateLimit.ts` falls back to a
per-process in-memory store — acceptable for a single container, not for
multiple replicas.
