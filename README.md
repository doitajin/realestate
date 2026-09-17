# Real Estate Portal — Oman

A single-company real estate listing portal for Oman. The company owns its property inventory and
manages its own agents, leads, customers and viewings. There is no agency tenancy model.

Bilingual **English / Arabic with full RTL**, built as a modular monolith on **Next.js 16** and
**Payload CMS 3.88** over **PostgreSQL**.

> **Documentation.** Start at [`docs/README.md`](docs/README.md). The implementation reference in
> [`docs/reference/`](docs/reference/) describes what the code actually does; the numbered documents
> in `docs/` are the original specifications.

## What it includes

- **Public site** — property search and detail, projects, developers, locations, agent directory,
  favorites, saved searches, reviews, contact, and PDPL privacy notice.
- **Customer dashboard** — enquiries, viewings, saved searches, favorites, preferences, notification
  feed, and self-service data export and erasure.
- **Agent dashboard** — lead pipeline, lead detail with activity timeline, follow-ups, viewing
  calendar, availability, derived client list, listing management with submit-for-review, performance
  metrics.
- **Admin dashboard** — control centre, property approval queue, review moderation, reports with CSV
  and PDF export, notification template management, MFA administration, audit log.
- **Payload CMS admin** — 32 collections and 2 globals with bilingual labels and role-gated
  visibility.
- **AI listing assistant** — grounded only in published properties, with a per-user daily quota and
  booking tools.
- **Compliance** — immutable consent records, data-subject export and erasure requests, breach
  register with a 72-hour clock, and a 45-day DSR deadline.

## Stack

Next.js 16 (App Router, React 19) · Payload CMS 3.88 · PostgreSQL · Tailwind 4 + daisyUI 5 ·
next-intl · Zod · Tiptap-style Lexical rich text · Vitest + Playwright · Docker

Optional, all self-disabling when unconfigured: S3-compatible media storage, Qdrant vector search,
Redis rate limiting, SMTP, WhatsApp and SMS delivery, Sentry, and an MCP server exposing read-only
listing intelligence.

## Quick start

```bash
docker compose up -d     # Postgres 16 on :5432, Qdrant on :6333
npm install
cp .env.example .env     # set DATABASE_URL and a PAYLOAD_SECRET of 32+ characters
npm run seed             # super admin, taxonomies, locations, developers, sample projects
npm run dev              # http://localhost:3000
```

Then open `http://localhost:3000/admin` to sign in and configure the site.

### Common commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run devsafe` | Clear `.next` first, then start |
| `npm run build` / `npm run start` | Production build and server (port 4000) |
| `npm run seed` | Idempotent database seed |
| `npm run test:unit` | Unit tests (no database) |
| `npm run test:int` | Integration tests (real Postgres) |
| `npm run test:e2e` | Playwright |
| `npm run lint` / `npm run typecheck` | Lint and type check |
| `npm run generate:types` | Regenerate `src/payload-types.ts` |
| `npm run payload migrate` | Apply migrations |

## Configuration

Almost everything is configurable at runtime from **Admin → Site Settings**, with no redeploy:
branding and contact details, maintenance mode, map provider, currency, media storage provider,
theme colours, the AI provider and model, and legal/DPO details. Page-level SEO lives in the Page SEO
tab; site-wide SEO defaults live in the SEO Settings global.

Environment variables cover infrastructure and optional integrations — see
[`docs/reference/08-operations.md`](docs/reference/08-operations.md) for the complete list.

Two things to know:

- **Do not set `AI_PLUGIN_ENABLED=true`.** `@ai-stack/payloadcms` 3.68.0 is incompatible with Payload
  3.88.0 and blanks admin form fields. The central AI model works without it.
- **Do not enable `PAYLOAD_DB_PUSH` outside local development.** It bypasses the migration history.

## Architecture in one paragraph

Next.js route groups split the public site, the dashboards and the Payload admin panel. Server
Components read through the Payload Local API, so there is no internal HTTP hop and public responses
are constrained by explicit whitelist DTOs in `src/lib/publicDto.ts` rather than by transport.
Business logic lives in `src/services/` and `src/lib/`; Payload hooks stay focused on lifecycle
concerns. PostgreSQL is the source of truth; Redis is never one. Authorization is enforced by
`src/access/index.ts` at the collection and field level, with row-level scoping returning Payload
`where` fragments rather than booleans. Full detail in
[`docs/reference/01-architecture.md`](docs/reference/01-architecture.md).

## Health and operations

- `GET /api/health` returns `200 {ok:true}` when the app and database are up, `503` otherwise. The
  Dockerfile `HEALTHCHECK` probes it every 30 seconds.
- Database backup: `./scripts/backup-db.sh` writes a compressed dump to `./backups/`. Without a local
  `pg_dump`, run it inside the Postgres container — the script prints the exact command.
- Verification gates, migration caveats and runbooks: [`docs/reference/08-operations.md`](docs/reference/08-operations.md).

## Known gaps

The most significant open item is that **data retention and permanent erasure are not implemented** —
the policy is published but `scripts/retention-cleanup.ts` does not exist. `FeatureFlags` is authored
but never read, and end-to-end tests are configured but absent. The full inventory, with a suggested
order of work, is in [`docs/reference/09-known-gaps.md`](docs/reference/09-known-gaps.md).

## Contributing

Read [`docs/AGENTS.md`](docs/AGENTS.md) for the architecture, security, database, coding and testing
rules, and [`docs/reference/`](docs/reference/) for how the system currently behaves. Every feature is
done when it has server-side validation, authorization, tests, loading/empty/error states, responsive
behaviour and Arabic/RTL consideration.
