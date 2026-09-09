# Gap-Fill Plan — Production-Readiness, Security Deferrals, Analytics

Verified gaps (scan of repo): no CI, no health endpoint, no env validation, no error monitoring, no local compose/backup story; rate limiting in-memory only; no AI per-user quota; consent has an `analytics` category with no provider wired. Channel stubs (WhatsApp/SMS) explicitly **out of scope** (user decision). Dependency majors partially constrained by `@ai-stack/payloadcms` pins.

## Tasks (ordered)

0. **DB schema sync (push missing fields into DB)** — the `users` config has columns absent from ALL migrations: preference fields `buy_rent_preference` (+ `enum_users_buy_rent_preference`), `budget_min`, `budget_max`, `preferred_locations` (localized hasMany → verify storage, likely jsonb on `users_locales`), plus older never-migrated `data_scope` (+ enum), `mfa_enabled`, `mfa_secret`, `email_verified`, `email_verification_token`, `email_verification_expires`. Write ONE hand-written idempotent migration `src/migrations/20260909_*.ts` following the `20260908_180000.ts` convention (`ADD COLUMN IF NOT EXISTS`, `DO $$` guard for enums/constraints) covering all of the above; regenerate `payload-generated-schema.ts` if the tooling allows, and run `npm run payload migrate` against the local dev `DATABASE_URL` (up only; `down` drops the preference columns). Do NOT use `payload migrate:create` (interactive enum prompts) or `PAYLOAD_DB_PUSH` (dev-only, leaves history stale). The `ai-usage` table from task 6 gets its own migration when implemented.

1. **CI pipeline** — `.github/workflows/ci.yml`: on push/PR to `master`: `npm ci`, add `"typecheck": "tsc --noEmit"` script, run `npm run typecheck`, `npm run lint` (0 errors bar), `npm run test:unit` (vitest.unit.config.mts runs unit+int).
2. **Env validation** — `src/lib/env.ts`: zod schema for fatal vars (`DATABASE_URL`, `PAYLOAD_SECRET` ≥32 chars); validate at top of `payload.config.ts`; throw in production, warn in dev. No other vars touched (all optional by design).
3. **Health endpoint** — `src/app/api/health/route.ts`: GET → DB `SELECT 1` via payload db driver; 200 `{ok:true}` / 503 on failure. Add `HEALTHCHECK` to `Dockerfile` (`wget -qO- http://127.0.0.1:3000/api/health`).
4. **Local compose + backup** — `docker-compose.yml` with `postgres:16` and `qdrant/qdrant` services only (app runs via `npm run dev`); `scripts/backup-db.sh` wrapping `pg_dump "$DATABASE_URL"` + README section.
5. **F3 — shared rate limiting** — add `ioredis`; extract `src/lib/rateLimit.ts` (fixed window, same 60/min). If `REDIS_URL` set → Redis `INCR`+`EXPIRE`; else current in-memory fallback. Wire into `src/proxy.ts` `rateLimit()` (Node runtime confirmed). Do not change prefixes/behavior otherwise.
6. **F1 — AI per-user daily quota** — new collection `ai-usage`: `{ user, day (YYYY-MM-DD), count }`, compound-unique user+day; helper `consumeAiQuota(payload, user)` → allowed:boolean. In `assistant/route.ts` after auth: increment + 429 `{code:'AI_QUOTA_EXCEEDED'}` when over. Limits: customer 50/day, agent/admin/super_admin 500/day, override via `AI_DAILY_QUOTA`. Unit-test the helper.
7. **Error monitoring (opt-in)** — `@sentry/nextjs` behind `SENTRY_DSN` (inert when unset): server init + `instrumentation.ts`; verify version supports Next 16 at implementation; if incompatible → substitute a minimal `src/lib/reportError.ts` no-op logger seam and stop (do not force Sentry).
8. **Analytics stub** — GA4 via `next/script`, loaded only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` set AND CookieConsent `analytics` granted; extend consent context with a readable `granted(category)` hook if missing.
9. **F6 — dependency majors (best-effort)** — try `ai` + `@ai-sdk/*` majors that clear vulnerable `@ai-sdk/provider-utils`/`undici`. `@ai-stack/payloadcms@3.68` pins `ai@^6`, `@ai-sdk/anthropic@^2` — if peer conflicts block it, keep current overrides, document residual risk (undici HIGH nested in AI SDK, not reachable cross-origin), and stop. Never force-break the plugin.

## Constraints / decisions
- Do not modify `src/proxy.ts` behavior beyond the rate-limit store swap; auth-header injection untouched.
- All new env vars: document in `.env.example`; optional, app must boot without them (except existing fatal two).
- New i18n strings (quota 429 UI, if any) go in both `messages/en.json` and `messages/ar.json`.
- Pre-existing dirty worktree (sitemap work, payload-types) — leave untouched, do not commit.

## Validation
- `npm run typecheck`, `npm run lint` (0 errors), `npm run test:unit` all green.
- Migration task: `npm run payload migrate` succeeds on local DB; re-run is a no-op (idempotent); `\d users` in psql shows `buy_rent_preference`, `budget_min`, `budget_max`, `preferred_locations`; profile-preferences UI saves and reloads persisted values.
- CI workflow green on push.
- `docker compose up -d postgres qdrant` → `npm run dev` boots; `/api/health` 200; kill DB → 503.
- With `REDIS_URL`: two app instances share the 60/min IP budget (manual curl loop).
- Logged-in customer → 51st AI chat in a day → 429 `AI_QUOTA_EXCEEDED`; widget shows quota message.
- GA script absent without measurement ID / without consent; present with both.
