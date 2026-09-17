# Architecture

> **Scope.** This is an *implementation reference*: it describes what the code in `src/` actually
> does today. The numbered documents in `docs/` (01–17) are the original **specifications** and are
> sometimes ahead of or behind the code. Where they disagree, this reference wins.

## 1. What the system is

A single-company real estate listing portal for Oman. The company owns its inventory and manages its
own agents, leads, customers and viewings. There is no agency tenancy model — no independent
agencies, no agency subscriptions, no agency billing.

It ships as a **modular monolith**: one Next.js 16 application containing the public site, three
role-scoped dashboards, the Payload CMS admin panel, and the REST API surface.

Bilingual English / Arabic with full RTL. Every public URL is locale-prefixed (`/en/...`, `/ar/...`).

## 2. Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js `^16.3.4`, App Router, React `19.2.6` | Route groups split frontend / dashboard / Payload |
| CMS + API | Payload `3.88.0` (`@payloadcms/next`) | Owns REST + GraphQL + admin UI |
| Database | PostgreSQL via `@payloadcms/db-postgres` | Drizzle-managed; **not** PostGIS (see §9) |
| Rich text | `@payloadcms/richtext-lexical` | |
| Styling | Tailwind `^4.3.3` + daisyUI `^5.7.18` | Theme tokens are admin-editable, see `themeValidation.ts` |
| i18n | `next-intl ^4.14.2` | Public site; Payload has its own i18n catalogue |
| Validation | Zod `^4.4.3` + `noValidate` forms | `src/lib/schemas.ts` |
| Auth | Payload auth + custom session strategy | TOTP MFA for admins |
| Media | `sharp` + WebP re-encode, optional S3 | Multi-provider adapter driven by Site Settings |
| Vector search | Qdrant (`@qdrant/js-client-rest`) | AI assistant only, optional |
| Cache/limits | Redis (`ioredis`) | Rate limiting only, optional |
| Email | `nodemailer` | SMTP; console adapter fallback |
| Charts | `recharts ^3.10.1` | Dashboards |
| Maps | Leaflet, MapLibre, Google Maps loader | Provider chosen in Site Settings |
| Errors | `@sentry/nextjs` | No-op unless DSN set |
| Tests | Vitest (unit + integration), Playwright (E2E) | |

## 3. Repository map

```
src/
  access/          Role/permission helpers — the single RBAC source of truth
  app/
    (frontend)/[locale]/   Public site (locale-prefixed, RTL-aware)
    (dashboard)/[locale]/  Agent / customer / admin dashboards + MFA
    (payload)/             Payload admin panel + its REST/GraphQL routes
    api/                   Hand-written REST endpoints
    media/[...path]/       Legacy media URL → redirect
    sitemap.xml/, sitemap/ Sitemap index + per-locale child sitemaps
  collections/     32 Payload collection definitions
  components/      React components (public, dashboard, admin, primitives)
  data/            Static data (currencies)
  globals/         SiteSettings, SeoSettings
  hooks/           Payload field/collection hooks (crm, entityCaches, project, property, qdrant, review)
  i18n/            next-intl routing + admin label catalogues (collections.{en,ar}.json)
  lib/             Domain logic: auth, notify, ai/, map/, sentry/, crypto, formatting…
  migrations/      Hand-written, idempotent SQL migrations
  services/        Cross-collection business services (property search + DTO)
  storage/         Multi-provider S3 adapter + plugin
  proxy.ts         Edge middleware: CSP, security headers
messages/          next-intl catalogues (en.json, ar.json)
scripts/           Seeds, migrations, audit + verification gates
tests/             unit/ (no DB) and int/ (real Postgres)
```

## 4. Runtime topology

```
                        ┌──────────────────────── Browser ────────────────────────┐
                        │  Public site (/en, /ar)   Dashboards   Payload admin     │
                        └───────────────┬──────────────┬──────────────┬───────────┘
                                        │              │              │
                                   (frontend)     (dashboard)     (payload)
                                        │              │              │
   ┌────────────────────────────────────▼──────────────▼──────────────▼─────────┐
   │                        Next.js 16 (single process)                          │
   │  • Server Components fetch via Payload Local API (no HTTP hop)              │
   │  • src/proxy.ts → CSP + security headers on every response                  │
   │  • Hand-written routes under src/app/api/*                                  │
   │  • Payload REST/GraphQL under src/app/(payload)/api/*                       │
   └───┬──────────────┬───────────────┬──────────────┬───────────────┬───────────┘
       │              │               │              │               │
  PostgreSQL      Qdrant          Redis           S3/MinIO        SMTP / WhatsApp
  (source of    (vector index,  (rate limit,    (media, when     (notifications,
   truth)        optional)       optional)       configured)      optional)
```

Key point: the public site and dashboards read through the **Payload Local API** during server
rendering, so there is no internal HTTP hop and no risk of leaking privileged fields into a public
DTO — the DTO layer is what constrains the payload, not the transport.

## 5. Rendering and routing model

Three route groups, each with its own root layout:

| Group | Path | Auth posture |
|---|---|---|
| `(frontend)` | `/[locale]/…` | Public; some routes redirect to login |
| `(dashboard)` | `/[locale]/dashboard/…` | Auth-gated server-side in the layout |
| `(payload)` | `/admin`, `/api/*` | Payload's own auth |

Both `(frontend)` and `(dashboard)` root layouts are `force-dynamic` — they read the current user,
theme tokens and site settings per request. That is deliberate: theming and branding are
admin-editable at runtime, so they cannot be baked at build time.

### Locale handling

- `src/i18n/routing.ts` defines the locales; `src/i18n/request.ts` resolves the active one.
- `src/lib/seoPath.ts` owns `SITE_LOCALES`, `isSiteLocale` and `localizePath` — an idempotent prefix
  swap used everywhere a path is emitted (notifications, sitemap, canonical URLs, redirects).
- Locale-less paths are **never** stored or emitted. A bare `/dashboard/agent` 307-redirects to
  `/en/dashboard/agent`, so any code that stores a link must store a locale-less path and let
  `notifyUser` prefix it with the *recipient's* `preferredLanguage`.

### Rendering strategy

- Public, SEO-sensitive pages are Server Components using `unstable_cache` wrappers in
  `src/lib/cachedQueries.ts` (home listings, filter data, published count, home locations, and the
  project/developer/location/agent list + detail readers). Each entry carries a cache tag and TTL.
- Cache tags are invalidated from Payload hooks (`src/hooks/entityCaches.hooks.ts`,
  `revalidateLocationCaches`) so an admin edit is visible without a redeploy.
- Client Components are used only for interaction: forms, map, chat widget, filters, toggles.

## 6. Request lifecycle (authenticated dashboard page)

1. `src/proxy.ts` attaches CSP and security headers.
2. The group layout calls `authenticateFirstFactor()` (`src/lib/auth.ts`) — first factor only, so an
   MFA-enabled admin can still reach the unlock page.
3. Unauthenticated → redirect to `/[locale]/login`.
4. The layout resolves brand, theme CSS vars, avatar and messages, then renders `Header` +
   `DashboardNav` (role-aware) + `Footer`.
5. The page itself calls `authenticate()` for full auth (first factor **plus** MFA) before touching
   privileged data.
6. API routes call `authenticate()` / `authenticateFirstFactor()` directly; several also call
   `requireRole` / `requirePermission` from `src/lib/routeGuard.ts` as a second, route-layer check.

Anything that changes **who is signed in** must call `hardNavigate()` from `src/lib/sessionNav.ts`
rather than `router.push()` + `router.refresh()`. A soft navigation keeps the stale server-rendered
shell and the user appears logged in as the previous identity.

## 7. Layering rules

- **Payload** is the content and operational-administration layer, not the business-logic layer.
- Complex workflows live in `src/services/` and `src/lib/`, not in large Payload hooks.
- `src/collections/` stays modular; reusable access functions live in `src/access/`, reusable fields
  in `src/fields/`-style helpers, blocks in `src/blocks/`.
- Public responses are built by explicit whitelist serializers in `src/lib/publicDto.ts`
  (`publicFields`, `toPublicProperty`, `toPublicAgent`, `toPublicMedia`, `toPublicReview`). Internal
  fields are never copied through — the DTO enumerates what is allowed, so a new admin field cannot
  leak by default.
- PostgreSQL is the source of truth for business data. Redis is never a source of truth.

## 8. Env-gated capabilities

Every optional integration self-disables when its configuration is absent, so the app runs unchanged
with defaults (local disk media, no AI, no MCP, no vector search).

| Capability | Gate | Behaviour when unset |
|---|---|---|
| S3 / cloud media | Site Settings → Storage (complete provider) | Media stays on local disk |
| MCP server | `MCP_ENABLED=true` | No `/api/mcp` |
| Payload AI plugin | `AI_PLUGIN_ENABLED=true` + a provider key | Field-level AI actions absent |
| AI assistant + central model | Site Settings → AI, else `AI_*` env | `/api/ai/assistant` returns 503 |
| Qdrant vector search | `QDRANT_URL` (+ `QDRANT_API_KEY`) | Sync hook and semantic retrieval no-op |
| Redis | `REDIS_URL` | In-process Map rate limiter |
| SMTP | `SMTP_HOST/USER/PASSWORD/FROM` | Console email adapter |
| WhatsApp / SMS | `WHATSAPP_PROVIDER` / Twilio vars | Those channels no-op |
| Sentry | `NEXT_PUBLIC_SENTRY_DSN` | Sentry modules no-op |
| CSP | `CSP_MODE` (off/report/enforce) | Report-only in production |

Two capabilities deserve a warning:

- **The Payload AI plugin is deliberately off.** `@ai-stack/payloadcms` 3.68.0 is not compatible with
  Payload 3.88.0 and causes blank admin form fields when active. `AI_PLUGIN_ENABLED` must stay unset
  until a compatible release ships. The *central* AI model (Site Settings → AI) is independent of
  this and works today.
- **`FeatureFlags` is authoring-only.** The collection exists and is editable, but no runtime code
  reads it. Gating today is done by hard-coded role/feature sets in `src/access/index.ts` and
  `src/lib/routeGuard.ts`.

## 9. Search architecture

Public property search is deliberately PostGIS-free (see `docs/09-search-module.md` for the SQL path
if geo performance becomes a problem). Coordinates are plain `latitude`/`longitude` columns:

- Non-geo queries paginate in the database (12 per page, max 50).
- Geo queries build a bounding box, fetch the box with `pagination: false`, refine with a Haversine
  distance in JS, optionally sort by distance, then paginate in memory.
- Raw coordinates are never returned to the client — only a rounded `distance` in metres, and
  `locationPrecision` (`exact` / `approximate` / `hidden`) controls exposure.

Qdrant vector search exists but is used **only** by the AI assistant. It is not part of the public
search page. See [07-search-and-ai.md](07-search-and-ai.md).

## 10. Deployment

- `Dockerfile` builds the Next.js app; the image's `HEALTHCHECK` probes `GET /api/health` every 30s.
- `docker-compose.yml` provides Postgres 16 and Qdrant for local development; the app itself runs
  with `npm run dev`.
- `docker-compose.prod.yml` is the production composition.
- `GET /api/health` runs `SELECT 1` and returns `200 {ok:true}` or `503`.
- Schema changes are applied with migrations — never by hand against production. See
  [08-operations.md](08-operations.md).

## See also

- [02-data-model.md](02-data-model.md) — every collection and global
- [03-features.md](03-features.md) — the feature catalogue
- [04-api-reference.md](04-api-reference.md) — every hand-written endpoint
- [05-security-and-rbac.md](05-security-and-rbac.md) — the permission model
- [06-i18n.md](06-i18n.md) — bilingual architecture
- [07-search-and-ai.md](07-search-and-ai.md) — search, matching, AI assistant
- [08-operations.md](08-operations.md) — env, migrations, gates, runbooks
- [09-known-gaps.md](09-known-gaps.md) — what is not built yet
