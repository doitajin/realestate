# Payload Plugin → Product Features Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement task-by-task (after user says "implement phase N").

**Goal:** Turn the three already-configured Payload plugins (storage-s3, payload-ai, plugin-mcp) into concrete, user-facing product features in the `realestate` Oman portal — not just config. Each plugin gets one focused feature.

**Architecture:** The plugins are env-gated in `src/payload.config.ts` (Phase from prior plan). This plan builds *features on top*: (A) S3-backed media with responsive delivery; (B) an AI property-content studio (generate + Arabic translate) plus an internal Gemini assistant route reusing the same provider; (C) an MCP read-only "listing intelligence" resource + a customer-facing AI listing assistant widget that queries the CMS via an internal route. All AI/MCP paths stay read-only / centrally keyed.

**Tech Stack:** Payload 3.88.0, `@payloadcms/storage-s3`, `@mvriu5/payload-ai` + `@ai-sdk/google`, `@payloadcms/plugin-mcp`, Next.js 16 App Router (frontend group `src/app/(frontend)`), `ai` (Vercel AI SDK) already a dependency.

---

## Part 0 — Plugin → Feature mapping

| Plugin | Product feature | Deliverable |
|---|---|---|
| `@payloadcms/storage-s3` | **Responsive S3 media** | Media uploads → S3 when `S3_*` set; frontend `PropertyGallery`/`PropertyCard` serve sized URLs (`card`/`large`) via `next/image` for performance. |
| `@mvriu5/payload-ai` | **Property content studio + assistant** | (1) `shortDescription`/SEO auto-generate + Arabic `title`/`description` translate in admin (plugin built-in, scoped); (2) internal `POST /api/ai/assistant` route (Gemini) that answers listing questions using published properties. |
| `@payloadcms/plugin-mcp` | **Listing intelligence (read-only)** | (1) custom MCP `market-snapshot` resource (live counts by location/type) via `mcp.resources`; (2) documented connection for external MCP clients at `/api/mcp`. No write tools. |

---

## Part 1 — Feature A: Responsive S3 media

**Objective:** Media uploads land in S3 (already wired) and the frontend consumes the plugin's generated `imageSizes` instead of the full original, improving LCP on listing pages.

**Files:**
- Modify: `src/components/PropertyGallery.tsx`
- Modify: `src/components/PropertyCard.tsx`
- Create: `src/lib/mediaUrl.ts` (helper resolving sized URL with S3/disk fallback)

### Task A1: media URL helper
Create `src/lib/mediaUrl.ts`:
```ts
import type { Media } from '@/collections/Media' // or import type from payload-types

type MediaLike = {
  url?: string
  sizes?: Record<string, { url?: string }>
}

/** Resolve a sized media URL, falling back to the original. */
export function mediaUrl(media: MediaLike | null | undefined, size?: 'thumbnail' | 'card' | 'medium' | 'large'): string | undefined {
  if (!media) return undefined
  if (size && media.sizes?.[size]?.url) return media.sizes[size]!.url
  return media.url
}
```

### Task A2: Update PropertyCard to sized image
In `src/components/PropertyCard.tsx`, replace the plain `<img>` block:
```tsx
// before
{property.primaryImage?.url ? (
  <img src={property.primaryImage.url} alt={property.primaryImage.alt || property.title} />
) : null}

// after
import Image from 'next/image'
import { mediaUrl } from '@/lib/mediaUrl'
const src = mediaUrl(property.primaryImage, 'card')
{src ? (
  <Image src={src} alt={property.primaryImage?.alt || property.title} width={800} height={600} sizes="(max-width:768px) 100vw, 33vw" />
) : null}
```
> Note: with S3, `url`/`sizes.*.url` are absolute S3 URLs — `next/image` needs `remotePatterns` for the bucket host. Add the S3 host to `next.config.ts` `images.remotePatterns` (read `S3_ENDPOINT`/`S3_BUCKET` at config load). When S3 is off, URLs are local (`/media/...`) which Next serves fine.

### Task A3: Update PropertyGallery to sized images
In `src/components/PropertyGallery.tsx`, use `mediaUrl(m, 'large')` for the main image and `mediaUrl(m, 'thumbnail')` for thumbnails via `next/image` (replace the three `<img src={...url}>)` usages).

### Task A4: Register S3 host in next.config (remotePatterns)
Modify `next.config.ts` to push a remote pattern for the bucket when `S3_BUCKET` is set:
```ts
const s3Host = process.env.S3_ENDPOINT
  ? new URL(process.env.S3_ENDPOINT).host
  : process.env.S3_BUCKET
    ? `${process.env.S3_BUCKET}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com`
    : undefined
// inside images: { remotePatterns: [ ...(s3Host ? [{ protocol: 'https', hostname: s3Host }] : []) ] }
```

### Task A5: Verify
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 errors.
- `npm run build` → success.
- Manual (S3 off): gallery/card still render local `/media/...` images.

---

## Part 2 — Feature B: AI property content studio + assistant

**Objective:** Editors get AI generate/translate on Properties (plugin built-in, already enabled via `generateFields: true` + `translate: true`); plus a real product endpoint that answers customer listing questions with Gemini over published properties.

**Files:**
- Modify: `src/payload.config.ts` (tighten AI `collections` — already done; add `maxOutputTokens` + `maxTokenUsage` guard)
- Create: `src/app/(frontend)/api/ai/assistant/route.ts`
- Create: `src/components/ListingAssistant.tsx`
- Modify: `src/app/(frontend)/properties/[slug]/page.tsx` (mount widget)

### Task B1: Tighten AI plugin options (cost guard)
In `src/payload.config.ts` `payloadAiPlugin({...})`, add:
```ts
maxOutputTokens: 1200,
maxTokenUsage: { type: 'user', perDay: 50_000, perWeek: 250_000 },
```
(Keeps generate/translate safe against runaway usage.)

### Task B2: Internal assistant route (Gemini over CMS)
Create `src/app/(frontend)/api/ai/assistant/route.ts`:
```ts
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { generateText } from 'ai'
import { google } from '@ai-sdk/google'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return NextResponse.json({ error: 'AI not configured' }, { status: 503 })
  }
  const { question } = await req.json()
  if (!question || typeof question !== 'string') {
    return NextResponse.json({ error: 'question required' }, { status: 400 })
  }
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'properties',
    where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
    limit: 25,
    depth: 0,
  })
  const context = docs
    .map((p: any) => `- ${p.title?.en ?? p.title}: ${p.shortDescription?.en ?? ''} (${p.purpose}, ${p.price} OMR, ${p.location})`)
    .join('\n')
  const { text } = await generateText({
    model: google(process.env.GOOGLE_GENERATIVE_AI_MODEL || 'gemini-2.5-flash'),
    system: 'You are a polite Oman real-estate assistant. Answer ONLY from the listings below. If none match, say so.',
    prompt: `Listings:\n${context}\n\nQuestion: ${question}`,
  })
  return NextResponse.json({ answer: text })
}
```
> Reuses the SAME env key/provider as the payload-ai plugin — single source of truth.

### Task B3: Listing assistant widget
Create `src/components/ListingAssistant.tsx` (client component): a small input + answer box that `POST`s to `/api/ai/assistant`. Keep it compact (daisyUI, radius 8–12px per design system), mobile-first single column.

### Task B4: Mount widget on property detail page
In `src/app/(frontend)/properties/[slug]/page.tsx`, import and render `<ListingAssistant />` in a sidebar/section.

### Task B5: Regenerate importmap (AI components) + verify
- `npm run generate:importmap` (payload-ai injects admin UI when enabled).
- `npx tsc --noEmit`, `npm run lint`, `npm run build` → green.
- Manual (with `GOOGLE_GENERATIVE_AI_API_KEY` set): open a property page, ask "any 2BR apartments for sale in Muscat?" → answer returned.

---

## Part 3 — Feature C: MCP listing intelligence (read-only)

**Objective:** Expose a live, aggregated, read-only "market snapshot" to MCP clients (and document external connection). No write tools.

**Files:**
- Modify: `src/payload.config.ts` (`mcp` resources in `mcpPlugin({ mcp: { resources: [...] } })`)

### Task C1: Add market-snapshot MCP resource
In `src/payload.config.ts`, extend the `mcpPlugin` call (inside the `mcpEnabled ? mcpPlugin({...}) : undefined` block) with a `mcp` section:
```ts
mcpPlugin({
  collections: { /* existing find-only map */ },
  globals: { /* existing */ },
  mcp: {
    resources: [
      {
        name: 'market-snapshot',
        title: 'Market Snapshot',
        description: 'Live counts of published properties by location and type.',
        uri: 'market://snapshot',
        mimeType: 'application/json',
        handler: async (_uri, req) => {
          const payload = req.payload
          const byLocation = await payload.find({ collection: 'properties', where: { status: { equals: 'published' } }, limit: 0, depth: 0 })
          // simple aggregation
          const agg: Record<string, number> = {}
          for (const p of byLocation.docs as any[]) {
            const key = `${p.location || 'unknown'}:${p.purpose || 'unknown'}`
            agg[key] = (agg[key] || 0) + 1
          }
          return { contents: [{ uri: 'market://snapshot', text: JSON.stringify(agg), mimeType: 'application/json' }] }
        },
      },
    ],
  },
})
```
> Resource handlers are part of the stable `mcp` config (not `experimental.tools`) → safe for production. No create/update/delete exposed.

### Task C2: Document external MCP connection
Add a short section to `README.md` (or `AGENTS.md`):
```
## MCP (read-only)
Enabled when MCP_ENABLED=true. Endpoint: http://localhost:3000/api/mcp
Create an API key via the auto-generated `api-keys` collection, then connect any MCP client
(Claude Desktop, ChatGPT, etc.) using the Streamable HTTP transport. Only `find` on
properties/projects/developers/enquiries/media/users + `market-snapshot` resource are exposed.
```
(Confirm exact mount path `/api/mcp` via curl during Task C3.)

### Task C3: Verify
- `npx tsc --noEmit` → 0 errors.
- `npm run build` → success.
- With `MCP_ENABLED=true` + a created API key: `curl -i http://localhost:3000/api/mcp` returns MCP handshake (200/expected protocol response). External client can list `market-snapshot` resource.

---

## Part 4 — Cross-cutting & full verification

| # | Check | Command | Expected |
|---|---|---|---|
| 1 | Types | `npx tsc --noEmit` | 0 errors |
| 2 | Lint | `npm run lint` | 0 errors (only pre-existing `any` warnings) |
| 3 | Build | `npm run build` | success |
| 4 | Importmap | `npm run generate:importmap` | regenerates (AI admin UI registered when enabled) |
| 5 | S3 fallback | build/dev with no `S3_*` | media still local; gallery/card render |
| 6 | AI route | dev with `GOOGLE_*` set | `/api/ai/assistant` returns answer |
| 7 | MCP | dev with `MCP_ENABLED=true` | `/api/mcp` reachable; resource read-only |

---

## Part 5 — Risks / tradeoffs

- **next/image + S3:** absolute S3 URLs require `remotePatterns` (Task A4). Without it, images 400 in production. The hostname differs for MinIO/R2 (use `S3_ENDPOINT` host).
- **AI cost:** `maxTokenUsage` guard added (B1). The public `/api/ai/assistant` route is unauthenticated by default — rate-limit or gate behind auth before prod exposure (note as follow-up).
- **MCP exposure:** `/api/mcp` is reachable by anyone with an API key. Keep `find`-only + the snapshot resource; never enable `experimental.tools`.
- **Localization:** AI `translate` only fills *empty* localized fields and never overwrites — safe for the en/ar setup.
- **payload-ai importmap:** must regenerate after enabling; if admin UI components 404, re-run `generate:importmap`.

---

## Execution order (phased)
- **Phase A** — Tasks A1→A5 (responsive S3 media)
- **Phase B** — Tasks B1→B5 (AI studio + assistant route/widget)
- **Phase C** — Tasks C1→C3 (MCP read-only snapshot)
- Commit per phase.
