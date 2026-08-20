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

#### Docker (Optional)

If you prefer to use Docker for local development instead of a local MongoDB instance, the provided docker-compose.yml file can be used.

To do so, follow these steps:

- Modify the `MONGODB_URL` in your `.env` file to `mongodb://127.0.0.1/<dbname>`
- Modify the `docker-compose.yml` file's `MONGODB_URL` to match the above `<dbname>`
- Run `docker-compose up` to start the database, optionally pass `-d` to run in the background.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

### Docker

Alternatively, you can use [Docker](https://www.docker.com) to spin up this template locally. To do so, follow these steps:

1. Follow [steps 1 and 2 from above](#development), the docker-compose file will automatically use the `.env` file in your project root
1. Next run `docker-compose up`
1. Follow [steps 4 and 5 from above](#development) to login and create your first admin user

That's it! The Docker instance will help you get up and running quickly while also standardizing the development environment across your teams.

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
- The per-field model picker is disabled via `access.settings` — the model comes from the central Site Settings → AI config, which also drives our own features below.

A customer-facing endpoint also exists: `POST /api/ai/assistant` answers listing questions grounded only in published properties (`src/app/(frontend)/api/ai/assistant/route.ts`), surfaced via the `ListingAssistant` widget on property pages.

> Note: `/api/ai/assistant` is currently unauthenticated. Add a rate-limit or auth gate before public production exposure.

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
