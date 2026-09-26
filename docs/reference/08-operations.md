# Operations

## 1. Environment variables

Every variable the code reads. Nothing here is required unless marked — unset optional integrations
self-disable.

### Core (required in production)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. `validateFatalEnv()` throws in production when missing |
| `PAYLOAD_SECRET` | Payload signing secret. Must be ≥ 32 characters or production boot throws |
| `SERVER_URL` | Canonical server URL. Takes precedence over the build-time value below |
| `NEXT_PUBLIC_SERVER_URL` | Build-time public URL, used as a fallback |
| `NODE_ENV` | Standard |

`DATABASE_URI` is also read in one place as an alternative name.

### Branding and delivery

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_BRAND_NAME` | Brand name fallback when Site Settings has none |
| `NEXT_PUBLIC_BRAND_DOMAIN` | Brand domain fallback |
| `NOTIFY_BASE_URL` | Base URL used when building notification links |
| `MEDIA_HOSTS` | Comma-separated extra hosts allow-listed for `next/image` |
| `PORT` | Server port (the `start` script pins 4000) |

### Email and messaging

| Variable | Purpose |
|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | SMTP transport. When any is missing, a console adapter is used so Payload init never throws in dev or CI |
| `WHATSAPP_PROVIDER` | `meta` or `twilio` |
| `WHATSAPP_API_KEY`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_GRAPH_VERSION` | Meta Cloud API |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`, `TWILIO_SMS_FROM` | Twilio WhatsApp and SMS |

### AI

| Variable | Purpose |
|---|---|
| `AI_ENABLED` | Master switch for the assistant and central model |
| `AI_PROVIDER` | `google` / `openai` / `anthropic` / `mistral` / `openrouter` |
| `AI_API_KEY` | Central provider key (the encrypted Site Settings value takes precedence) |
| `AI_MODEL` | Model id |
| `AI_DAILY_QUOTA`, `AI_DAILY_QUOTA_STAFF` | Per-user daily request limits (default 50 / 500) |
| `AI_PLUGIN_ENABLED` | Enables the `@ai-stack/payloadcms` field-level plugin. **Leave unset** — see §2 |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY` | Per-provider keys, used as fallbacks and read by the plugin |

### Optional services

| Variable | Purpose |
|---|---|
| `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION` | Vector search. Unset → semantic retrieval and the sync hook no-op |
| `REDIS_URL` | Shared rate limiter. Unset → in-process `Map` |
| `DB_POOL_MAX` | Postgres connections this process may open. Explicit override — wins over the shared budget below |
| `DB_POOL_TOTAL_CONNECTIONS`, `DB_INSTANCE_COUNT` | Instance cap and how many app processes share it; the pool becomes `(total − 4) / instances`. Use these when replicas scale |
| `MCP_ENABLED`, `MCP_COLLECTIONS` | Read-only MCP server at `/api/mcp` |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_TRACES_SAMPLE_RATE` | Error reporting. Unset → Sentry modules no-op |
| `CSP_MODE`, `CSP_REPORT_URI` | `off` / `report` / `enforce`; production defaults to report-only |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION` | Alternative S3 configuration; the Site Settings → Storage values are the primary path |

### Development and CI only

| Variable | Purpose |
|---|---|
| `PAYLOAD_DB_PUSH` | `true` enables Drizzle schema push. **Local dev only** — it leaves the migration history stale |
| `BASE_URL` | Target for `scripts/verify-detail-render.cjs` |
| `CI`, `PW_WORKERS` | Playwright tuning |
| `NO_PROXY` | Proxy bypass for local calls |

## 2. Two configuration warnings

**Do not set `AI_PLUGIN_ENABLED=true`.** `@ai-stack/payloadcms` 3.68.0 is not compatible with
Payload 3.88.0 and produces blank admin form fields when active. The comment in
`src/payload.config.ts` is explicit about this. The central AI model is independent of the plugin and
works without it.

**Do not enable `PAYLOAD_DB_PUSH` outside local development.** It bypasses the migration history.

## 3. Local development

```bash
docker compose up -d          # Postgres 16 on :5432, Qdrant on :6333
npm install
npm run dev                   # http://localhost:3000
```

Other scripts:

| Command | Purpose |
|---|---|
| `npm run devsafe` | Removes `.next` first, then starts dev |
| `npm run dev:webpack` | Dev with the webpack bundler instead of Turbopack |
| `npm run build` | Production build |
| `npm run start` | Production server on port 4000 |
| `npm run seed` | Idempotent seed: super admin, taxonomies, locations, developers, two projects |
| `npm run generate:types` | Regenerate `src/payload-types.ts` |
| `npm run generate:importmap` | Regenerate the admin import map after adding admin components |
| `npm run lint`, `npm run typecheck` | Lint and type check |

`scripts/seed-arabic.ts` writes the Arabic values for localized fields through the Local API with
`locale: 'ar'`, and never touches the English rows.

`scripts/delete-all-data.ts` is destructive dev cleanup for properties, projects, developers,
locations and agents.

## 4. Database and migrations

Schema changes are **hand-written, idempotent SQL migrations** in `src/migrations/`, following the
`ADD COLUMN IF NOT EXISTS` / guarded-constraint pattern.

```bash
npm run payload migrate
```

Two things to know before you touch migrations:

**The dev database has a poisoned migration history.** `realestate_fresh` has a single row in
`payload_migrations` with `batch = -1`, so `payload migrate` tries to replay all 24 migrations and
fails. Apply SQL with `scripts/apply-locale-migration.ts` instead:

```bash
npx tsx scripts/apply-locale-migration.ts --target <content-locale|settings-review|ai-model-text|unlocalize-identity|localize-slugs> \
  [--preflight] [--verify] [--dry-run] [--rollback]
```

The script snapshots affected tables, applies inside a transaction, and diffs row counts. Always run
`--preflight` first: it reports the current schema state, so "work still outstanding" is visible
before anything is written. `--verify` checks postconditions (column types, `absentColumns`, relaxed
`NOT NULL`, locale-table shape and backfill) separately from the apply — a committed transaction is
not evidence that the intended shape is there.

> **A schema change is not complete without `npm run build`.** `.env` sets `NODE_ENV=production`, so
> the app on port 4000 is a `next start` production build and Payload's config is baked in at build
> time. After a migration that moves or drops a column, the running build keeps querying the old
> shape and every affected page 404s — with a **200** status, so a status-code check will not notice
> (`09-known-gaps.md` §14).

**`payload migrate:create` is unusable here.** To obtain a migration's shape, stand up a scratch
database with `PAYLOAD_DB_PUSH=true` and diff. Migrations need no registration — they are picked up
by their `up` / `down` named exports.

For a push-mode dev database, `scripts/apply-migration-sql.ts` runs a migration module's
`upStatements()` directly through `pg`.

### Connection pool sizing

The managed Postgres instance behind production is small: **`max_connections = 20`**, of which only
**16** are reachable by the app.

| | |
|---|---|
| `max_connections` | 20 |
| `superuser_reserved_connections` | 3 — a non-superuser role (`avnadmin`) cannot take these |
| platform `client backend`s | 1 — Aiven's `management-agent` |
| **usable by the app** | **16**, shared across *all* replicas |

Over-committing makes the database refuse the connection outright (SQLSTATE **53300**), which breaks a
query and surfaces as an opaque **500** on whatever endpoint happened to be serving. Both variants
appear in practice:

```
sorry, too many clients already
remaining connection slots are reserved for roles with the SUPERUSER attribute
```

> **Count only `client backend` rows.** `pg_stat_activity` lists ~14 rows here, but `checkpointer`,
> `background writer`, `walwriter`, `io worker`, `archiver`, `autovacuum launcher`, the TimescaleDB
> launcher and `pg_cron launcher` are postmaster processes and hold **no** connection slot. Counting
> them understates the budget by half. Filter with `where backend_type = 'client backend'`.

`src/lib/dbPool.ts` is the single source of truth. Precedence:

1. `DB_POOL_MAX` — explicit override, always wins.
2. `(DB_POOL_TOTAL_CONNECTIONS − 4) / DB_INSTANCE_COUNT` — the shared budget. The 4 reserved slots are
   the 3 superuser-reserved plus Aiven's management client.
3. `8` — the default: half the usable 16, deliberately conservative, *safe for one instance* rather
   than *all of it*.

**Raise `DB_INSTANCE_COUNT` when you add app replicas, or they will collectively overdraw the instance
again.** `tests/unit/dbPool.test.ts` pins the arithmetic and
`npx tsx scripts/verify-db-pool-budget.ts` re-derives the real budget from the live server and fails
if the constants have drifted — run the latter after any Aiven plan or tuning change.

`idleTimeoutMillis` is **10 s** (not 30 s): `max` is a *ceiling, not a floor*, so a process that once
peaked keeps holding slots while `idle` — observed holding 9 for over 7 hours — and the next process to
start is the one that gets refused. Reaping idle clients quickly is part of the fix, not a tuning
detail.

For a push-mode dev database, `scripts/apply-migration-sql.ts` runs a migration module's
`upStatements()` directly through `pg`.

### Localizing a field

Localizing a field **moves its column** into a `<table>_locales` table:

- `_parent_id` is an **integer** for collections and globals, and a **varchar** for arrays.
- The migration must create the locale table and backfill it from the original column.
- Never synthesise a locale row by hand. `ADD COLUMN IF NOT EXISTS` guards the column, not the
  table, so a hand-written shortcut can leave a table that does not exist.
- `localized + required` forces the value into **every** locale row — the column is `NOT NULL` in
  `_locales`, so any write that omits it in that locale is a hard validation error.
- `localized + unique` produces `UNIQUE (<field>, _locale)` — per-locale uniqueness, globally across
  parents. The index **name** is derived from the *parent* table (`properties_slug_idx`), even though
  the index lives on `properties_locales`. Do not hand-derive it: regenerate
  `src/payload-generated-schema.ts` and read the result.
- **`fallbackLocale` does not apply to queries**, only to reads. A `where` on a localized field
  matches the requested locale's row and nothing else. Moving a field that is used in a `where`
  clause (a `slug`, say) can therefore retire working URLs; backfill **every** locale row, and resolve
  cross-locale misses explicitly (`src/lib/slugResolution.ts`).

`src/payload-generated-schema.ts` is not imported at runtime. Regenerate it with
`npx payload generate:db-schema` when the shape matters.

### Backups

`./scripts/backup-db.sh` writes a compressed `pg_dump` into `./backups/`. Without a local `pg_dump`,
run it inside the Postgres container — the script prints the exact command.

For targeted snapshots the project convention is JSON dumps under
`.workbuddy-ai/backups/<label>/<table>.json` rather than `pg_dump` output.

## 5. Media storage

`multiProviderS3Plugin` binds a custom adapter to the `media` collection with **local storage kept
on**. It pushes to S3 only when a complete provider is configured in Site Settings → Storage, so
media stays on local disk by default.

- Providers: local, AWS, R2, DO, Wasabi, B2, Linode, MinIO, custom.
- `storageConfig.ts` reads the global through a raw `db.findGlobal` to avoid a circular `afterRead`
  deadlock, with a 30-second cache.
- Uploads are re-encoded to WebP (q82), originals capped at 2400×2400, with `thumbnail`, `card`,
  `medium` and `large` variants.
- `next.config.ts` allow-lists the S3 host in `images.remotePatterns` automatically when S3 is
  configured.

### Image-only upload fields

`validateImageOnly` is the enforcement layer for direct API writes. `applyImageOnlyUploadGuards()`
additionally attaches a client-side field component to every upload field that uses that validator,
so the picker and dropzones refuse non-images up front rather than leaving a stray PDF in the library.

The guard keys off the `validateImageOnly` **function reference**, so if that validator is ever
renamed or wrapped the guard silently stops applying. `applyImageOnlyUploadGuards()` therefore throws
at boot when it matches zero fields — fail loudly rather than ship a silent regression.

## 6. Health and observability

- `GET /api/health` runs `SELECT 1` and returns `200 {ok: true}` or `503`. The Dockerfile
  `HEALTHCHECK` probes it every 30 seconds.
- Sentry is wired in `src/instrumentation.ts`, `src/instrumentation-client.ts` and
  `src/lib/sentry/{server,edge}.ts`, and no-ops without a DSN.
- `audit-logs` records security-relevant actions with redacted values.
- The admin control centre surfaces a security-events feed and the recent audit log.

## 7. Testing

```bash
npm run test:unit    # Vitest, no database
npm run test:int     # Vitest, real Postgres
npm run test:e2e     # Playwright
npm test             # all three
```

| Suite | Covers |
|---|---|
| `tests/unit/access.test.ts` | The full `permRead/Create/Update/Delete` role matrix, `isAdmin` / `isAdminOrAgent` / `isGuest`, `readOwnOrAdmin`, field-level access, `canAssignRole`, `deleteSuperAdminOnly` |
| `tests/unit/channels.test.ts` | WhatsApp (Meta and Twilio) and SMS env detection, request shapes, plain-text conversion, error handling, `dispatchChannels` fan-out |
| `tests/unit/documentAccess.test.ts` | Role ranking, fail-closed `canReadDocument`, `relationshipId` unwrapping |
| `tests/unit/licence.test.ts` | Expiry and expiry-warning logic including missing and unparseable dates |
| `tests/unit/propertyHooks.test.ts` | Status transitions (including the super-admin bypass), defaults, slug generation, primary-agent sync, reference sequencing and the gap regression |
| `tests/unit/publicDto.test.ts` | DTO whitelisting, non-leakage of admin fields, document filtering by rank |
| `tests/int/crm.int.spec.ts` | Lead reference generation, `enforceAgentLeadScope` on follow-ups |
| `tests/int/reviews.int.spec.ts` | Review eligibility rules, duplicate rejection, rating-summary recompute on delete |

## 8. Verification gates

Run these before merging. Each one exists because a real defect slipped past a weaker check.

| Script | What it proves |
|---|---|
| `npx tsc --noEmit` | Types. **Scope to `src` and `scripts`** — `tests/int/*` carries 16 pre-existing errors (localized `{en}` vs `string`, `payload.create` overloads), so the bare `npm run typecheck` is red for unrelated reasons |
| `npx eslint <files>` | Lint. One pre-existing warning at `ProfileForm.tsx:47` |
| `scripts/audit-localized-flags.ts` | Every text-bearing field is flagged correctly. **Await the config Promise** or it inspects nothing |
| `scripts/verify-admin-i18n-keys.cjs` | Every `t()` key exists in both catalogues with parity |
| `scripts/verify-collection-labels.ts` | Admin labels are `{en, ar}` objects, not auto-labelled English strings |
| `scripts/verify-locale-parity.ts` | Every localized field path has Arabic coverage. Fails on 4 pre-existing CMS **content** gaps (was 18; see `09-known-gaps.md` §5) |
| `scripts/verify-detail-render.cjs` | Property/project detail pages render localized chrome with no raw enum slugs. Needs `BASE_URL` and a running server |
| `scripts/verify-ai-key-invariants.ts --round-trip` | The stored AI key is either absent or ciphertext, is never the mask or plaintext, and is header-sendable. `--round-trip` performs a save/read cycle and restores the original |
| `scripts/verify-notifications.ts` | 58 checks: every notification trigger driven through its real entry point, the `notifyUser` contract, the consume APIs, and cross-user denial. Asserts no JSON-blob locale rows, no unresolved `{{token}}`, and per-locale links and templates. Needs the dev server and cleans up after itself |

`scripts/audit-frontend-hardcoded.ts` is an audit rather than a gate; `--strict` makes it exit 1.

> **Break-test every gate that passes.** A gate that recognises only some spellings validates only
> those. `verify-admin-i18n-keys.cjs` once missed `getTranslations` entirely, skipped 573 of 1208 call
> sites, and still printed PASS. When a gate passes, confirm it would have failed on the bug you were
> looking for.

## 9. Deployment

- `Dockerfile` builds the app; `HEALTHCHECK` probes `/api/health` every 30s.
- `docker-compose.prod.yml` is the production composition.
- Apply migrations as a deploy step — never by hand against production.
- `validateFatalEnv()` runs at module load, so a missing `DATABASE_URL` or a short `PAYLOAD_SECRET`
  fails the build rather than the first request.
- Set `CSP_MODE=enforce` only after the report-only phase is clean.

## 10. Runbooks

**The site hangs on every request.** Payload telemetry is disabled in `src/payload.config.ts`
(`telemetry: false`) precisely because its fetch has no timeout and blocked every `getPayload()` call
for ~55 seconds. If the hang returns, check that this flag is still set.

**`payload migrate` replays everything and fails.** Expected on the push-managed dev database. Use
`scripts/apply-locale-migration.ts`.

**Arabic pages show English.** Check, in order: the write used per-locale `locale:` rather than an
`{en, ar}` object; the cache key includes the locale; `localizedValueFor(v, locale)` is used rather
than `localizedValue(v)`; and `verify-locale-parity.ts` for missing content.

**A notification arrives with a raw `{{token}}`.** A key in `templateData` is missing or empty.
`substituteTokens` leaves unresolved tokens verbatim rather than blanking them.

**A user appears logged in as someone else after switching accounts.** The navigation used
`router.push()` instead of `hardNavigate()`.

## See also

- [01-architecture.md](01-architecture.md) — the topology these procedures operate on
- [06-i18n.md](06-i18n.md) — catalogue layout and line-ending conventions
- [09-known-gaps.md](09-known-gaps.md) — what is deliberately unfinished
