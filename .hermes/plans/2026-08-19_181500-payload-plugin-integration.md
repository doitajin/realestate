# Payload Plugin Integration Plan (v2) — `realestate`

> **For Hermes:** Use subagent-driven-development skill to implement task-by-task (after user says "implement phase N").

**Goal:** Integrate the three already-installed-but-unwired Payload plugins that the user confirmed are needed — **`@payloadcms/storage-s3`**, **`@payloadcms/plugin-mcp`**, **`@mvriu5/payload-ai`** — into the `realestate` Payload 3.88.0 config, and remove the two that are genuinely redundant (cloud-storage, payload-multilang).

**Architecture:** `realestate` is a Payload 3.88.0 CMS (Postgres + Next.js) for an Oman real-estate portal with built-in en/ar `localization` + RBAC, and a `Media` collection (`slug: 'media'`). We wire three first-party/community plugins behind env guards:
- **storage-s3** → `media` uploads to S3 (env-reserved already; local disk fallback when unset).
- **plugin-mcp** → exposes safe CMS resources (read-only collections + globals) for AI/MCP clients, gated by an API-keys collection + access control.
- **payload-ai** → admin AI assistant with Google Gemini (the org's AI stack) for content generation + translation, centrally configured (no per-user keys).

**Tech Stack:** Payload 3.88.0, `@payloadcms/storage-s3`, `@payloadcms/plugin-mcp`, `@mvriu5/payload-ai` + `@ai-sdk/google` (peer), `payload.config.ts` plugin registry.

---

## Part 0 — Final plugin disposition (confirmed by user)

| Package | Declared | Needed | Action |
|---|---|---|---|
| `@payloadcms/storage-s3` (3.88.0) | ✅ | ✅ | **Integrate** |
| `@payloadcms/plugin-mcp` (3.88.0) | ✅ | ✅ (user confirmed) | **Integrate** |
| `@mvriu5/payload-ai` (1.6.4) | ✅ | ✅ (user confirmed) | **Integrate** (+ add `@ai-sdk/google` peer) |
| `@payloadcms/plugin-cloud-storage` (3.88.0) | ✅ | ❌ | **Remove** — redundant with storage-s3 (S3-only) |
| `@roxxel/payload-multilang` (0.0.12) | ✅ | ❌ | **Remove** — superseded by built-in `localization` (en/ar) + RBAC AR |

**Net:** integrate **3**, remove **2**.

---

## Part 1 — Environment variables

Append to `/d/gazelle/Demos/applications/realestate/.env.example`.

```env
# ─── S3 media storage (optional — local disk when unset) ───
S3_BUCKET=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_ENDPOINT=
S3_REGION=us-east-1

# ─── MCP plugin (optional — disabled when unset) ───
# Enable MCP server + auto-create the api-keys collection
MCP_ENABLED=false
# Comma-separated collection slugs exposed as read-only MCP resources
MCP_COLLECTIONS=properties,projects,developers,enquiries,media,users

# ─── Payload AI assistant (optional — disabled when unset) ───
# Google Gemini is the org AI provider (matches existing AI-SDK usage elsewhere)
GOOGLE_GENERATIVE_AI_API_KEY=
GOOGLE_GENERATIVE_AI_MODEL=gemini-2.5-flash
# Set true to let each admin store their own Gemini key; false = central key only
ALLOW_USER_AI_KEYS=false
```

**Rationale:** every plugin is gated behind an env flag so `npm run dev` with no env keeps the current local-only behavior (safe default). S3/storage, MCP, and AI each degrade gracefully.

---

## Part 2 — Install missing peers

```bash
cd /d/gazelle/Demos/applications/realestate
npm add @ai-sdk/google@^3.0.80
```
(Required peer of `payload-ai` for Gemini. Anthropic/OpenAI/Mistral peers are optional — skip them.) Confirm in `package.json` `dependencies`: `@ai-sdk/google` present, `~3.x`, pinned to match peer `^3.0.80`.

---

## Part 3 — `payload.config.ts` wiring

**File:** `/d/gazelle/Demos/applications/realestate/src/payload.config.ts`

### Step 1 — imports (add after line 8 RBAC import)
```ts
import { s3Storage } from '@payloadcms/storage-s3'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { payloadAiPlugin } from '@mvriu5/payload-ai'
```

### Step 2 — replace the empty S3 `if`-block (lines 106–110)
```ts
// S3 media storage — only when configured; otherwise Payload uses local disk.
const s3Enabled = Boolean(
  process.env.S3_BUCKET && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY,
)

const storagePlugin = s3Enabled
  ? s3Storage({
      collections: { media: { prefix: 'media' } },
      bucket: process.env.S3_BUCKET as string,
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY as string,
          secretAccessKey: process.env.S3_SECRET_KEY as string,
        },
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: Boolean(process.env.S3_ENDPOINT),
      },
    })
  : undefined
```

### Step 3 — MCP plugin factory (gated)
```ts
const mcpEnabled = process.env.MCP_ENABLED === 'true'

const mcpCollections = (process.env.MCP_COLLECTIONS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean) as Array<'properties' | 'projects' | 'developers' | 'enquiries' | 'media' | 'users'>

const mcpPluginInstance = mcpEnabled
  ? mcpPlugin({
      collections: mcpCollections.reduce<Record<string, { enabled: { find: boolean } }>>((acc, slug) => {
        acc[slug] = { enabled: { find: true } }
        return acc
      }, {}),
      // Site-wide globals available as read-only MCP resources
      globals: {
        'site-settings': { enabled: { find: true, update: false } },
        'seo-settings': { enabled: { find: true, update: false } },
      },
    })
  : undefined
```
> Keep capabilities **read-only** (`find` only) for the first rollout — no MCP write/delete tools, and `experimental.tools` left **disabled** (off in prod by default anyway). This is the safe, production-sane default.

### Step 4 — payload-ai plugin factory (gated)
```ts
const aiEnabled = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY)

const aiPlugin = aiEnabled
  ? payloadAiPlugin({
      // Centrally configured Gemini — no per-user keys unless explicitly allowed
      allowUserApiKeys: process.env.ALLOW_USER_AI_KEYS === 'true',
      providers: [
        {
          id: 'google',
          label: 'Google Gemini',
          apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY as string,
          defaultModel: process.env.GOOGLE_GENERATIVE_AI_MODEL || 'gemini-2.5-flash',
          models: [{ label: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash' }],
        },
      ],
      collections: {
        properties: { read: true, create: true, update: true, delete: false },
        projects: { read: true, create: true, update: true, delete: false },
        developers: { read: true, create: true, update: true, delete: false },
        enquiries: { read: true, update: true, delete: false },
        media: { read: true, update: true },
      },
      generateFields: true,
      aiInput: true,
      translate: true,
    })
  : undefined
```

### Step 5 — assemble plugins array (replace lines 81–104 `const plugins = [...]`)
```ts
const plugins = [
  seoPlugin({
    collections: ['properties', 'projects', 'developers'],
    generateTitle: ({ doc }) => {
      const title = typeof doc.title === 'string' ? doc.title : (doc.title as { en?: string })?.en
      return `Real Estate${title ? ` | ${title}` : ''}`
    },
    generateURL: ({ doc, collectionSlug }) => {
      const slug = (doc as { slug?: string }).slug
      if (!slug) return ''
      if (collectionSlug === 'properties') return `/properties/${slug}`
      if (collectionSlug === 'projects') return `/projects/${slug}`
      return `/${slug}`
    },
  }),
  payloadPluginRBAC({
    autoModifyUsersCollection: true,
    targetCollections: [],
    translations: { en: rbacEn, ar: rbacAr },
  }),
  ...(storagePlugin ? [storagePlugin] : []),
  ...(mcpPluginInstance ? [mcpPluginInstance] : []),
  ...(aiPlugin ? [aiPlugin] : []),
]
```

> **Note on import order:** `payloadAiPlugin` mutates the `users` collection (adds `aiProvider`/`aiApiKey` only when `allowUserApiKeys` is true) and may add an AI dashboard view. Because RBAC `autoModifyUsersCollection` already touches `users`, load RBAC **before** payload-ai so both operate on the same collection object deterministically.

---

## Part 4 — Remove the two redundant packages

```bash
npm remove @payloadcms/plugin-cloud-storage @roxxel/payload-multilang
```
Then confirm no dangling imports:
```bash
grep -rn -E "plugin-cloud-storage|payload-multilang|@roxxel" src 2>/dev/null | grep -v node_modules
```
Expected: **no output** (neither was ever imported — verified in earlier scan).

---

## Part 5 — Tests / validation matrix

Run from `/d/gazelle/Demos/applications/realestate`.

| # | Check | Command | Expected |
|---|---|---|---|
| 1 | Type check | `npx tsc --noEmit` | 0 errors |
| 2 | Lint | `npm run lint` | clean |
| 3 | Build | `npm run build` | success; `media`, `api-keys` (if MCP on) collections present; no "storage adapter not found" warnings |
| 4 | Dep tree | `npm ls @payloadcms/storage-s3 @payloadcms/plugin-mcp @mvriu5/payload-ai @ai-sdk/google` | all present |
| 5 | Removed deps gone | `npm ls @payloadcms/plugin-cloud-storage @roxxel/payload-multilang` | "not found" / removed |
| 6 | Default-mode boot (no env) | `npm run dev` | boots; media → local disk; no MCP/AI endpoints active; RBAC intact |
| 7 | S3 smoke (optional) | set `S3_*` → `npm run dev` | `media` uploads route to bucket |
| 8 | MCP smoke (optional) | `MCP_ENABLED=true` + boot | `/api/mcp` (or plugin endpoint) responds; api-keys collection exists; read-only resources listed |
| 9 | AI smoke (optional) | `GOOGLE_GENERATIVE_AI_API_KEY=...` + boot | admin shows AI assistant; generate/translate works on a `properties` doc |

> Tests #6 is the **regression gate** — the current local-only behavior must be preserved when env is unset.

---

## Part 6 — Risks, tradeoffs, open questions

- **MCP write tools:** intentionally **disabled**. The plugin's `experimental.tools` (auth/collections/config/jobs mutation) are off by default in production and are a security risk if enabled. First rollout = read-only resources only. Revisit only with explicit, scoped write needs.
- **MCP API-keys collection:** `mcpPlugin` auto-creates an `api-keys` collection and access settings. With `MCP_ENABLED=false` it is **not** registered — so the collection only appears when the flag is on. That's fine; just know the schema appears/disappears with the flag.
- **payload-ai dashboard/importmap:** the plugin injects admin views/components. After enabling, run `npm run generate:importmap` so the new client components are registered in `src/app/(payload)/admin/importMap.js` (Payload requires importmap entries for custom admin UI). Add this to validation step 3.
- **Gemini peer:** `@ai-sdk/google@^3.0.80` is the pinned peer; `realestate` currently has no `@ai-sdk/*` (booking-uae has it, realestate doesn't). Install only google.
- **No auto-migration of local media:** turning on S3 does not move existing local uploads. Current data is dev-only → low risk; plan a one-off migration script only if prod media exists.
- **Cost/abuse:** AI assistant calls Gemini per use; MCP exposes CMS data to any client holding an API key. Restrict MCP access (RBAC + key rotation) before any non-local exposure.

---

## Execution order (phased)

**Phase 1 — storage-s3**
- Task 1.1: `.env.example` S3 vars (Part 1 S3 block)
- Task 1.2: install nothing new (storage-s3 already present) — splice import + guard + plugins array (Steps 1/2/5 storage part)
- Task 1.3: validate (matrix #1,2,3,4,6,7)

**Phase 2 — plugin-mcp**
- Task 2.1: `.env.example` MCP vars (Part 1 MCP block)
- Task 2.2: splice mcp import + factory + plugins array (Steps 1/3/5 mcp part)
- Task 2.3: validate (matrix #1,2,3,8)

**Phase 3 — payload-ai**
- Task 3.1: `.env.example` AI vars + `npm add @ai-sdk/google` (Parts 1 AI block, Part 2)
- Task 3.2: splice ai import + factory + plugins array (Steps 1/4/5 ai part)
- Task 3.3: `npm run generate:importmap`
- Task 3.4: validate (matrix #1,2,3,5,9)

**Phase 4 — cleanup**
- Task 4.1: `npm remove` cloud-storage + payload-multilang (Part 4)
- Task 4.2: full matrix #1–6 green
- Commit per phase with descriptive messages.

**Decision summary:** Integrate **storage-s3 + plugin-mcp + payload-ai** (all gated behind env). Remove **cloud-storage + payload-multilang** (redundant/superseded).
