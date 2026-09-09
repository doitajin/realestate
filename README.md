# Payload Blank Template

This template comes configured with the bare minimum to get started on anything you need.

## Quick start

This template can be deployed directly from our Cloud hosting and it will setup MongoDB and cloud S3 object storage for media.

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. If you've already cloned this repo, skip to [Development](#development).

### Development

1. First [clone the repo](#clone) if you have not done so already
2. `cd my-project && cp .env.example .env` to copy the example environment variables. You'll need to add the `MONGODB_URL` from your Cloud project to your `.env` if you want to use S3 storage and the MongoDB database that was created for you.

3. `pnpm install && pnpm dev` to install dependencies and start the dev server
4. open `http://localhost:3000` to open the app in your browser

That's it! Changes made in `./src` will be reflected in your app. Follow the on-screen instructions to login and create your first admin user. Then check out [Production](#production) once you're ready to build and serve your app, and [Deployment](#deployment) when you're ready to go live.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).

## Plugins & Integrations

This project uses three Payload plugins, all gated behind environment variables so the app runs unchanged with defaults (local disk media, no AI, no MCP).

### 1. S3 media storage (`@payloadcms/storage-s3`)

When `S3_BUCKET`, `S3_ACCESS_KEY`, and `S3_SECRET_KEY` are set, the `media` collection uploads to S3 (with optional `S3_ENDPOINT` for MinIO/R2/Wasabi and `S3_REGION`). When unset, Payload uses local disk storage.

The frontend serves sized variants (`card`, `thumbnail`, `large`) through `next/image` — see `src/lib/mediaUrl.ts`. The S3 bucket host is allow-listed in `next.config.ts` `images.remotePatterns` automatically when S3 is configured.

### 2. AI content studio (`@ai-stack/payloadcms`)

Enabled when any provider key is set (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ELEVENLABS_API_KEY`, `MINIMAX_API_KEY`). The plugin reads these keys at **boot** — restart the server after changing them. Provides field-level AI actions on `text`/`textarea`/`richText`/`upload` fields of the `properties`, `projects`, and `developers` collections:

- **Compose / Proofread / Rephrase / Simplify / Expand / Translate** (en/ar) controls.
- **Image generation** on upload fields (output saved to `media`).
- The per-field model picker is disabled via `access.settings` — generation follows the **central Site Settings → AI model** (injected via `generationModels` in `src/lib/ai/pluginModel.ts`, resolved live per request, no restart needed), which also drives our own features below. The central model defaults to the free/low-cost catalog defaults (`gemini-2.5-flash`, `gpt-4.1-mini`, `claude-haiku-4-5`, …) when unset.

A customer-facing endpoint also exists: `POST /api/ai/assistant` answers listing questions grounded only in published properties (`src/app/api/ai/assistant/route.ts`), surfaced via the `ListingAssistant` widget on property pages and the `GlobalChatWidget` site-wide.

> Note: `/api/ai/assistant` requires login (any active user) and enforces a per-user daily quota (`AI_DAILY_QUOTA`, default 50/day for customers, 500/day for staff). The proxy's IP rate limit applies on top.

### 3. MCP — read-only listing intelligence (`@payloadcms/plugin-mcp`)

Enabled when `MCP_ENABLED=true`. Mounts an MCP server at `/api/mcp` (Streamable HTTP). An API-keys collection is auto-created to issue client credentials.

Exposed (read-only):
- Collections: the slugs listed in `MCP_COLLECTIONS` (default `properties,projects,developers,enquiries,media,users`), `find` only.
- Globals: `site-settings`, `seo-settings` (`find` only).
- A custom resource `market://snapshot` — live counts of published properties grouped by location and purpose.

No write/delete or experimental tools are enabled.

**Connecting an MCP client** (Claude Desktop, ChatGPT desktop, etc.):
1. Start the app and open Admin → create an API key in the auto-generated `api-keys` collection.
2. Point your MCP client at `http://localhost:3000/api/mcp` using the Streamable HTTP transport with that key.
3. The client can then read the collections/globals above and query the `market-snapshot` resource.

## Local services, health & backups

- `docker compose up -d` starts Postgres 16 (`localhost:5432`, user/pass/db `realestate`) and Qdrant (`localhost:6333`) for local development; the app itself runs with `npm run dev`.
- `GET /api/health` returns `200 {ok:true}` when the app and database are up, `503` otherwise. The Dockerfile `HEALTHCHECK` probes it every 30s.
- Database backup: `DATABASE_URL=postgres://... ./scripts/backup-db.sh` writes a compressed dump to `./backups/`. Without a local `pg_dump`, run it inside the postgres container instead (the script prints the exact command).

## Migrations

Schema changes are managed with hand-written, idempotent SQL migrations in `src/migrations` (pattern: `ADD COLUMN IF NOT EXISTS`, guarded enum/constraint creation). Apply with `npm run payload migrate`. Do not rely on `PAYLOAD_DB_PUSH` outside local dev — it leaves the migration history stale.
