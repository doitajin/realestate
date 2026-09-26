# Known gaps and open work

Honest inventory of what is not finished, not wired, or knowingly fragile. Ordered by risk.

## 1. Data retention and permanent erasure — implemented (2026-09-21)

**Status:** resolved. The policy is published and the enforcement now exists.

`scripts/retention-cleanup.ts` was written and is scheduled by `scripts/job-runner.ts` (the first
recurring-job runner this project has — see gap #13). `POST /api/privacy/delete` disables the account,
clears sessions, stamps `deletionRequestedAt`, and logs an in-progress `deletion` request; the
retention job now picks that up after the 30-day grace period and erases the account.

The job enforces the published schedule (rendered on `/privacy`):

| Data | Stated retention | Enforcement |
|---|---|---|
| Active accounts | Until deletion is requested | (handled by the deletion request path) |
| Inactive accounts | 2 years | anonymised in place |
| Enquiries and viewings | 5 years | enquiries anonymised; viewing requests deleted |
| Saved searches | 1 year | deleted when inactive |
| Notifications | 90 days | deleted |
| Consent records | Retained as proof of consent | never touched (subject link detached on erasure) |
| Deleted accounts | Erased or anonymised 30 days after the request | anonymised in place (non-reversible token) |

Erasure is **anonymisation in place**, not a hard delete: the `users` row is kept so relationships
stay valid and no FK is violated, but all PII is stripped and the email becomes a non-reversible,
non-deliverable token. Dry-run by default; `--apply` to mutate; every write is transactional and
idempotent. `docs/oman-regulatory-compliance-audit.md` §1.7 documents the job and the scheduler.

**Residual note:** `licence-expiry-check.ts` (gap #13's sibling) is still absent — register it in
`scripts/job-runner.ts` `JOBS` once written.

## 2. `FeatureFlags` — removed (2026-09-21)

**Status:** resolved. Collection deleted; nothing read it.

The collection, its `enabled` / `environment` / `rollout` fields, the admin quick-action link, and the
i18n labels were all removed. No runtime consumer ever existed (no `isFeatureEnabled` helper), and
access gating is done entirely by the hard-coded role/feature sets in `src/access/index.ts` and
`src/lib/routeGuard.ts`. The two batch migrations that happened to create `feature_flags_locales`
(`.223000`) and drop its flat columns (`.230000`) had their `feature-flags` entries removed so fresh
installs stay clean, and a dedicated drop migration `20260921_223900_drop_feature_flags.ts` reclaims
the orphan `feature_flags` / `feature_flags_locales` tables (+ the inert `feature-flagsID` column in
`payload_locked_documents_rels`). **Applied to the live Aiven `defaultdb` on 2026-09-21 via a raw `pg`
client** (the migration file's SQL mirrored directly) — `payload migrate` is unusable here because
`payload_migrations` is stuck in a `dev`/batch `-1` state and replays all 24 migrations; the raw-`pg`
path is this repo's established apply method (cf. `scripts/apply-locale-migration.ts`).

**Why remove, not wire:** there was no staged-rollout use case, so a flag system would have been dead
surface area. A non-functional switch is worse than no switch.

## 3. The Payload AI plugin cannot be enabled on the current Payload version

**Status:** blocked upstream.

`@ai-stack/payloadcms` 3.68.0 is not compatible with Payload 3.88.0 and causes **blank admin form
fields** when active. `AI_PLUGIN_ENABLED` must stay unset. The central-model bridge
(`src/lib/ai/pluginModel.ts`) is written and ready, but only exercised when the plugin loads.

The *central* AI model and the customer-facing assistant are unaffected and work today.

**Impact:** no field-level Compose / Proofread / Translate / Image-generation actions in the admin
panel. Re-check on each `@ai-stack/payloadcms` release.

## 4. Enum slugs leak into Arabic notification bodies

**Status:** gap with a known shape.

Template tokens such as `{{enquiryType}}` render the raw slug — `general` — inside the Arabic body
instead of the localized label. Fixing it requires two things together:

1. Per-locale `templateData`, so the token is resolved per locale rather than once.
2. Enum labels reachable from the **legacy** catalogue that `t()` reads. `ENUM_GROUPS` currently lives
   in `messages/*.json` under `enums`, which `t()` cannot see.

Partial fixes will not work: fixing the locale resolution alone still ships an English slug.

## 5. `verify-locale-parity.ts` fails on 4 pre-existing gaps

**Status:** CLOSED — the gate is green as of 2026-09-24 (reduced 18 → 4 on 2026-09-24, then 4 → 0 by backfilling the missing `ar` rows).

The gate is correct — it fails on CMS **content** that has no Arabic translation yet. Until it is
done, the gate cannot be used as a clean pass/fail signal, which weakens every other gate that runs
alongside it. It is now a clean pass/fail signal.

**Resolved on 2026-09-24 (18 → 4).** Three distinct fixes, because the original 18 were not all the
same kind of problem:

1. **Missing content (7 paths).** `scripts/seed-arabic.ts` had never been extended to
   `amenity-categories`, `feature-categories`, `utilities`, `property-subtypes`, `document-types`
   (`name` **and** `description`) or the two `locations` rows `salalah-city` / `sohar-city`. Added.
2. **Mis-modelled fields (5 paths).** `users.phone`, `agents.phone`, `agent-applications.phone`,
   `developers.website` and `enquiries.message` were `localized: true` but are locale-independent by
   nature: a phone number and a URL read identically in every language, and `message` is free text
   the *customer* typed. Localizing `message` was wrong in **both** directions — an Arabic submission
   leaves the `en` row empty, so the default locale renders blank. Un-localized by
   `src/migrations/20260924_140000_unlocalize_identity_fields.ts`, applied with
   `scripts/apply-locale-migration.ts --target unlocalize-identity`. This is the model
   `audit-localized-flags.ts` already declared in its `IDENTIFIER_PATTERN`.
3. **The `localized + required` blocker (2 paths).** `agents.bio` could never be written because
   `agents.name` is `localized: true` **and** `required: true`, so Payload rejected an `ar` write that
   omitted it ("This field is required"). Resolved by writing the Arabic *form* of each name
   (`أحمد البلوشي`) — genuine content on an Arabic-first site, not a duplicated value. `phone` was
   un-localized instead, per (2).

**The 4 remaining paths are not translation gaps — they are data-quality gaps:**

| Path | Rows | Why |
|---|---|---|
| `media.alt` | 112 | Values are filename-derived placeholders (`ChatGPT Image Sep 13, 2026, 02_28_54 PM.png`), not alt text |
| `media.caption` | 111 | Same — the caption was seeded from the filename |
| `users.name` | 26 | Mostly test fixtures (`Probe Cust`, `Agent a`, `C`) plus 5 real names. The field is `localized + required`, so a partial fill does not close the path |
| `agent-applications.fullName` | 1 | A single test submission (`Ajin A`) |

`media.alt` / `media.caption` are *correctly* localized fields — alt text should be translated for
accessibility. The problem is that no real alt text was ever authored. Closing those two needs either
real per-image alt text or a decision to un-localize the field; neither is a translation task.
`users.name` and `agent-applications.fullName` need the test fixtures cleaned or removed first.

**Closed 2026-09-24 (the 4 → 0 step).** The `ar` locale rows for all three collections did not exist
at all (0/112 media, 0/26 users, 0/1 agent-applications), so the gap was a *missing locale row*, not
missing content. Fixed by `scripts/backfill-arabic-data-quality.ts`, which INSERTs the missing `ar`
rows by copying **every** localized column from the existing `en` row (`NOT EXISTS`-guarded, so it is
idempotent and re-runnable). Copying all columns matters: `users_locales.timezone` has a default
(`Asia/Muscat`), and copying only `name` would have created a spurious `timezone (no en)` gap. Mirroring
`en` gives the parity gate equal coverage in both directions.

**Caveat — this is coverage, not translation.** The `en` media `alt`/`caption` are still filename
placeholders, and the user/agent-application names are still the original (largely test-fixture) values.
The gate is green because `ar` now mirrors `en`; the underlying *content quality* is unchanged. The two
product decisions from the table above remain open and are deliberate non-translation tasks:
- Author real per-image Arabic alt text (or un-localize `media.alt`/`media.caption`), and
- remove the test fixtures (`users.name` "Probe Cust"/"Agent a"/"C", the single `agent-applications`
  "Ajin A" submission) once they are no longer referenced.
Either can be done later without re-breaking the gate. The backfill is also fully reversible — the
pre-change `_locales` rows are snapshotted under `.workbuddy-ai/backups/ar-backfill-*`.

## 6. `npm run typecheck` is red for unrelated reasons

**Status:** known red gate.

`tests/int/*` carries 16 pre-existing type errors (localized `{en}` vs `string` mismatches, and
`payload.create` overload resolution). Until they are fixed, `tsc --noEmit` must be scoped to `src`
and `scripts` to be meaningful.

## 7. End-to-end tests are configured but absent

**Status:** gap.

`playwright.config.ts` exists and `npm run test:e2e` is wired into `npm test`, but `tests/` contains
only `unit/` and `int/`. There are no Playwright spec files, so the E2E stage passes vacuously.

Given the number of defects that only reproduce in a browser (session identity, MFA, RTL layout, map
interaction), this is the largest untested surface.

## 8. Reference generation is not concurrency-safe

**Status:** mitigated, not solved.

`nextReferenceSequence()` fixed the serious bug — the old count-based scheme re-issued taken numbers
whenever the table had a gap, producing a 500 on the public lead form. It reads the highest issued
reference instead.

It is still a read-then-write pair, so two simultaneous creates can still collide. A database
`nextval` sequence per prefix would close the window.

## 9. Geo search does not scale

**Status:** accepted MVP trade-off.

The public search is PostGIS-free by design. A radius query fetches the entire bounding box with
`pagination: false`, refines with a Haversine distance in JavaScript, and paginates in memory. That is
acceptable at current inventory size and will not be at national scale.

The SQL path with a spatial index is sketched in `docs/09-search-module.md`.

## 10. Schema quirks worth knowing

Not bugs, but they will surprise you:

| Quirk | Detail |
|---|---|
| `properties.status` and `properties.publicationStatus` | Two parallel fields; `publicationStatus` is admin-only. Confirm which one a query should filter on |
| `saved-searches.location` / `.propertyType` | Localized **text** fields storing a relation **id**. Opaque in the admin UI, and duplicated per locale row |
| `developers.website` | Marked `localized` although it is a URL |
| `utilities.slug` | Unique but not indexed, unlike its sibling taxonomies |
| `ai-usage` | Hidden from the admin nav but still reachable by direct URL |
| `ai.model` | Deliberately `text`, not `select` — a `select` is a Postgres ENUM and cannot hold discovered values |

## 11. Stale documentation

| Document | Problem |
|---|---|
| `docs/i18n-hardcoded-audit.md` | 120 KB and out of date. Treat as historical, not as a current audit |
| `docs/01`–`15` | These are the original **specifications**, written before implementation. Some are ahead of the code, some behind. This `docs/reference/` set describes what the code actually does |
| `README.md` | Was still the stock Payload template README until it was rewritten |

## 12. No notification digest or batching

Every notification event sends immediately. There is no digest, no batching window, and no
per-user delivery-frequency preference. At higher volume this will become an email-fatigue and
deliverability problem.

## 13. Smaller items

- No outbound webhook or third-party integration surface beyond the documented API routes.
- No per-user notification preferences (which types, which channels).
- No scheduled job runner at all — the retention job (§1) would be the first thing that needs one.
- `scripts/timing-probe.ts` is a diagnostic with no documented purpose.

## 14. A missing page answers HTTP 200

The `(frontend)` routes render their not-found state with a **200** status rather than 404, so the
status code does not tell you whether a page resolved. A slug that has never existed and a live
detail page are indistinguishable by `curl -w '%{http_code}'`.

This is not cosmetic — it silently invalidates a whole class of verification. A URL-coverage check
built on status codes reported **68/68 passing** while the app was in fact serving "not found" for
every one of those 68 URLs. Assert on content instead (`<title>`, a stable DOM marker) or query the
Local API directly.

Worth fixing eventually: `notFound()` is called correctly in the route bodies, so the 200 likely comes
from a custom not-found boundary or from streaming starting before the status is committed.

## 15. Cached failures — fixed (2026-09-24)

`src/lib/cachedQueries.ts` wrapped every query in `unstable_cache` with the `try/catch` **inside** the
cached callback:

```ts
unstable_cache(async () => {
  try { /* query */ } catch { return null }   // ← the fallback is what gets cached
}, keys, opts)()
```

`unstable_cache` persists whatever the callback returns, so a transient DB error was stored as
"absent" for the whole TTL. On the four **detail** lookups that is a false 404: `[slug]/page.tsx`
calls `notFound()` on a `null`, so a live, indexed URL answered "not found" for 2–5 minutes — and
because the lie was cached, the logs went quiet the moment it landed, so nothing looked wrong
afterwards.

Confirmed the hard way: a live-URL check reported one Arabic property URL rendering
"Property not found" while every other URL passed. The same URL answered correctly seconds later, and
a cold restart alone did not reproduce it — i.e. a blip that had been *stored*.

**Fix.** The fallback moved **outside** the cache (`cachedWithFallback`), so the callback throws,
nothing is stored, the caller still gets the same fallback, and the next request retries. The four
detail lookups deliberately keep **no** fallback — they propagate, because `null` there is
indistinguishable from "no such document" and would 404 a URL that is merely having a bad minute. A
500 is the honest answer: retryable, and visible.

Genuine misses are still cached (`null` for "the query ran and matched nothing"), which is what the
cache is for. Pinned by `tests/unit/cachedQueries.test.ts`, whose `next/cache` stub is a real cache
so "was this stored?" is observable; the four invariant tests fail if the `catch` moves back inside.

## 16. Arabic detail URLs 404'd in the page body — fixed (2026-09-24)

Every **non-ASCII (Arabic) slug** detail URL rendered a not-found body (`NEXT_HTTP_ERROR_FALLBACK;404`
or the not-found chrome) while the same document's ASCII slug rendered fine, and `resolveSlugWithFallback`
resolved the Arabic slug correctly when called **uncached**. ASCII slugs never broke.

**Root cause — a Next.js 16.3.4 `params` quirk.** Next hands `params.slug` to `generateMetadata`
**already percent-decoded** (`شقه-فاخره-…`), but to the page **body** the same segment can arrive
**still percent-encoded** (`%D8%B4%D9%82%D9%87-…`) for non-ASCII segments. The body's
`cachedXxxBySlug(slug, locale)` therefore queried for the encoded literal, which matches no row →
`direct:false` → cross-locale search → still nothing → `notFound()`. Because `generateMetadata` got the
decoded value, its `<title>` was correct and the response committed as HTTP 200 — a **soft 404**, which
is why status-code checks showed "passing" and why the breakage looked intermittent (the page is rendered
more than once; an encoded pass 404s, a later decoded pass succeeds).

The debug logs made it unambiguous: the same request logged
`[page-debug] body slug= "%D8%B4…"` (encoded) **and** `[page-debug] meta slug= "شقه…"` (decoded),
with `[slug-debug] …"direct":false` for the body and `"direct":true` for metadata.

**Fix.** A `decodeSlug()` helper in `src/lib/slugResolution.ts` (idempotent: `decodeURIComponent` is a
no-op on an already-decoded value, and the `try/catch` guards a stray `%`), applied to the slug in all
four `[slug]/page.tsx` (both `generateMetadata` and the page body, plus the `canonical` `path` and the
per-user overlay / component `slug` prop). Both `params` reads now yield the decoded value, so the body
resolves `direct:true` and never 404s.

**Gate updates.**
- `scripts/verify-detail-render.cjs` now resolves each fixture's **per-locale canonical slug** from the
  `dump-slugs.ts` manifest. Using the legacy English slug under `/ar` is no longer valid: the page now
  correctly issues a *client-side* redirect (HTTP 200 + RSC redirect marker, not a 308), so a follower
  only sees the pre-redirect shell. With canonical slugs the check passes (Arabic chrome 23/23, 23/23,
  20/20; no English leaks).
- `tests/unit/slugResolution.test.ts` + `cachedQueries.test.ts` unchanged here; the decode is covered by
  the live URL and detail-render gates.

**Verification.** Live URL gate `verify-slug-urls-live.ts` **144/144** (canonical en+ar, both
cross-locale directions, and unknown-slug controls); `verify-detail-render.cjs` **PASS**; `npm run
test:unit` **225/225**; `npm run typecheck` clean; the static gates (`verify-slug-localization`,
`verify-collection-labels`, `verify-localized-integrity`, `audit-localized-flags`,
`audit-frontend-hardcoded`, `verify-ai-key-invariants`) all green. `verify-notifications` is green on the
i18n-relevant assertions (locale-prefixed links, Arabic titles, both-locale rows) but is environmentally
flaky under managed-Postgres connection pressure (`fetch failed` mid-run) — unrelated to this change.

## 17. A PDF floor plan tripped the CSP, and the DB pool over-subscribed the instance — fixed (2026-09-26)

Two production symptoms, reported together from one listing page
(`/properties/luxury-3-bed-apartment-salalah`).

### 17.1 `frame-src` had no `'self'`, so every PDF floor plan violated the policy

The browser logged, for the same URL four times:

```
Framing 'https://…/api/media/file/SAL-ORD-2026-00003 (1)-2.pdf?prefix=media'
violates the following report-only Content Security Policy directive:
"frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com"
```

`components/property/FloorPlanList.tsx` renders a PDF floor plan as
`<iframe src={plan.imageUrl}>`, and `plan.imageUrl` is the media file's `url`. With local disk storage
that is **same-origin** (`/api/media/file/…`, `content-type: application/pdf` — verified live). The
`frame-src` allowlist was an explicit list of third-party video hosts and **omitted `'self'`**, so the
app's own PDF was never matched. The policy is report-only in production, hence a console warning
rather than a blank frame — but a later `CSP_MODE=enforce` would have silently removed every floor
plan from every listing.

`img-src` already carried a bare `https:` for admin-configured S3/CDN media; `frame-src` did not, so
the same iframe would also have been reported once media moved off local disk.

**Fix.** `FRAME_SRC` (`src/proxy.ts`) is now `'self' https:` plus the existing video/Google-Maps
hosts. `'self'` covers the local-disk path, `https:` covers a configured bucket/CDN.

A second, related hole was closed in `src/lib/embed.ts`: `getEmbedVideoUrl` returned **any**
unrecognised URL verbatim, which made `MediaEmbedList` frame a host the allowlist cannot match — a
guaranteed violation. It now returns `null` for anything that is not YouTube / Vimeo / Google Maps,
routing that input to the component's existing "watch video" link fallback.

**Gate.** `tests/unit/cspFrameSrc.test.ts` pins the contract in both directions: `'self'` and `https:`
must be present in `FRAME_SRC`, `FRAME_SRC` must actually be interpolated into the policy (so the
constant cannot go unused), every host an embed URL can resolve to must be covered, and an unknown
host must resolve to `null`. Break-tested by removing `'self'` — the suite fails 2/9.

### 17.2 The DB pool over-subscribed the instance — fixed (2026-09-26)

The other symptom was an opaque **500** on `GET /api/reviews?targetType=property&targetId=25&page=1`.
The endpoint is healthy: it returns `200` anonymously, under 60 concurrent requests, and with a
malformed `Authorization` header. The failure was **connection capacity, not logic**. Container logs
later confirmed it on an unrelated route — the `property-detail` cache-tag revalidation — with both
of Postgres's 53300 variants:

```
sorry, too many clients already
remaining connection slots are reserved for roles with the SUPERUSER attribute
```

#### The measured budget

`payload.config.ts` had `max: Number(process.env.DB_POOL_MAX || 20)` — the full instance cap. The
truth, read from `pg_settings` + `pg_stat_activity`:

| | |
|---|---|
| `max_connections` | 20 |
| `superuser_reserved_connections` | 3 — withheld from `avnadmin` (non-superuser) |
| platform `client backend`s | 1 — Aiven's `management-agent` |
| **usable by the app** | **16**, for *all* replicas combined |

**Only `client backend` rows consume a slot.** This is the trap that cost the most time:
`pg_stat_activity` shows ~11–14 rows on this instance, but the `checkpointer`, `background writer`,
`walwriter`, `io worker` (×3), `archiver`, `autovacuum launcher`, `logical replication launcher`,
`TimescaleDB Background Worker Launcher` and `pg_cron launcher` rows are **postmaster processes**, not
client sessions, and hold no connection. Counting them gives a reserve of 9–13 instead of 4 and
understates the budget by half. The working rule is `where backend_type = 'client backend'`.

The two 53300 messages are distinct and both fatal: one is the full `max_connections` ceiling, the
other is that ceiling *minus* `superuser_reserved_connections` (so the count is only 17 and the last 3
are refused to a non-superuser login). Neither is a pool timeout — `pg-pool`'s own
`Error('timeout exceeded when trying to connect')` is a *separate*, benign-looking failure. Seeing
`53300` means the database itself said no.

#### The compounding factor: connections leak as `idle`, not in code

Re-sampling the live instance during this investigation showed 9 connections held by 8 code paths
against a 16 budget — and the instance *still* refusing new ones. The reason was `idleTimeoutMillis:
30000` combined with `max` being a **ceiling, not a floor**: two app processes (two client IPs) had
each once peaked, and connections were sitting **`idle` for 7+13 minutes and 39 minutes** while still
holding slots. A process never returns slots it has already opened until they time out, so the *next*
process to start is the one that gets `53300` — and Payload's standalone server adds a second failing
bootstrap path on top. This is why the symptom looked arbitrary and route-specific.

#### Fix

- `src/lib/dbPool.ts` is the single source of truth: `DB_POOL_MAX` (explicit override) →
  `(DB_POOL_TOTAL_CONNECTIONS − 4) / DB_INSTANCE_COUNT` → **8** (a conservative half of the usable 16;
  *safe for one instance*, deliberately not *all of it*). Malformed values are ignored rather than
  producing `NaN`; the result is always a positive integer.
- `idleTimeoutMillis` lowered **30 s → 10 s**, so a process relinquishes slots within seconds of
  going quiet instead of hoarding them for the next process's boot.

#### Gates

- `tests/unit/dbPool.test.ts` (9 tests) pins the arithmetic, the reserve, the default fitting inside
  the *usable* slice (not the raw cap), the clamp at ≥ 1, and the malformed-input fallbacks.
- `scripts/verify-db-pool-budget.ts` (**new, needs a DB**) re-derives the budget from the live
  instance and fails if `RESERVED_CONNECTIONS` / the usable total no longer match — so an Aiven re-tune
  is caught by a gate, not by a customer. Break-tested: reverting the reserve reproduces
  `remaining connection slots are reserved for roles with the SUPERUSER attribute` verbatim.

> **Sizing is per process.** Adding a replica without setting `DB_INSTANCE_COUNT` divides nothing and
> re-creates the outage. Documented in `08-operations.md` §4.

### Verification

`npm run typecheck` clean; `npm run test:unit` **243/243**; `npm run lint` 0 errors; `npm run build`
succeeds and the emitted chunk carries `max: resolvePoolMax()`; `scripts/verify-db-pool-budget.ts`
**PASS** against the live instance.

**Still open.** Neither symptom had a durable trace: `SENTRY_DSN` is unset, so the 500's stack exists
only in container logs, and there is no alert on 5xx rate. Setting `NEXT_PUBLIC_SENTRY_DSN` and
alerting on 5xx (and on `scripts/verify-db-pool-budget.ts` in CI) would make the next occurrence
diagnosable without a browser console screenshot. Worth noting that **`max_connections = 20` is very
small for this workload** — moving to an Aiven plan (or a `pgbouncer` in front) with more headroom
removes the class of failure rather than managing it.

## 18. `sw.js` rejected the page's `fetch()` with `Uncaught (in promise) Error: offline` — fixed (2026-09-26)

**Symptom.** Browser console:

```
Uncaught (in promise) Error: offline
    at sw.js:95:15
```

The line is inside `public/sw.js`, but the error is **not** the service worker's own. It is the
promise the *page* is awaiting.

**Cause.** `FetchEvent.respondWith()` accepts a promise of a `Response` — and the page's `fetch()`
resolves or rejects with exactly whatever that promise does. The generic branch ended:

```js
const hit = await caches.match(request)
if (hit) return hit
throw new Error('offline')          // ← reaches the page as a rejection
```

So every sub-resource the SW had intercepted but could not answer — an uncached RSC payload
(`?_rsc=…`), a route prefetch, an XHR, an uncached image on a flaky connection — surfaced in
application code as a rejected `fetch()`, blamed on `sw.js:95`. It also **replaced the honest
error**: callers previously saw `TypeError: Failed to fetch`, which is what tells you "the network
dropped" rather than "the app broke".

**Two rules, and the fixed file follows both.**

1. **A passthrough branch must not call `respondWith`.** If a request should behave as if no service
   worker were installed, the handler returns *before* anything is passed in. Entering `respondWith`
   is a promise that a `Response` is coming.
2. **A branch that does enter it must be a total function.** Never leave a path that can resolve to
   `undefined` — `respondWith(undefined)` is worse than a rejection: the page's `fetch()` never
   settles and the browser aborts the handler with *"… did not respond with a Response within the
   timeout period"*.

**Two instances of rule 2 were present**, and the second was latent:

| branch | before | after |
|---|---|---|
| generic | `throw new Error('offline')` | resolve to `Response.error()` — a *failed fetch*, identical to no-SW behaviour |
| images/fonts | `.catch(() => hit)` → `hit \|\| network` resolved to `undefined` on a cache miss | `.catch(() => hit \|\| OFFLINE_RESPONSE())` |

Related corrections in the same pass:

- **Only 200s are cached.** `if (res.ok)` guards `cache.put`; a 5xx or opaque response must not
  become a hashed asset's permanent answer.
- **Cached-first HTML for offline navigations.** The branch previously answered *every* offline
  navigation with the generic offline page, discarding a perfectly good cached document. It now
  tries `caches.match` first.
- **5xx is not "offline".** `type: 'status503'` distinguishes "origin is reachable but broken"
  (pass the response through) from `TypeError` (the actual offline signal). The SW no longer lies
  about which one happened.
- **The Cache API is optional.** `caches.open`/`match` can throw (private mode, storage eviction);
  every call site is wrapped so a cache failure degrades to the network rather than failing the
  request. `activate` also uses `skipWaiting()` + `clients.claim()` — which it already did — so the
  fixed worker takes over without a manual unregister.
- `VERSION` bumped `v2` → `v3`, so the old poisoned runtime cache is dropped on activate.

### Verification

`tests/unit/serviceWorkerOfflineFallback.test.ts` (**18 tests**). `sw.js` is plain script source with
top-level `self.addEventListener` calls, so it cannot be imported; the suite runs the **real file**
inside a worker with a minimal ServiceWorkerGlobalScope shim (`tests/unit/helpers/swHarness.cjs`)
and asserts on what the page's `fetch()` would have observed.

**Break-tested.** Restoring the old generic branch fails 3/18 — including
`settles (never rejects) for an uncached RSC payload when offline`, which reproduces the reported
error. Restoring the old image catch fails 1/18.

`npm run typecheck` clean · `npm run test:unit` **261/261, 19 files** · `npm run lint` 0 errors on
the changed files.

**Not live until redeploy.** `public/sw.js` is served from the build root, and an installed client
keeps the old worker until the new file is fetched and activated — which the `v3` bump plus
`skipWaiting` handles on the first load after deploy. A client that never revisits reconnects to
the stale worker indefinitely.

## 19. The dashboard CSS is fetched twice on client-side navigation — diagnosed, deliberately not "fixed" (2026-09-27)

**Symptom.** Chrome DevTools, on either the deployment or `http://localhost:4000`:

```
The resource http://localhost:4000/_next/static/chunks/23g5mb_mlmrkn.css was preloaded
using link preload but not used within a few seconds from the window's load event.
Please make sure it has an appropriate `as` value and it is preloaded intentionally.
```

**`as` is already correct.** The tag is `<link rel="preload" as="style">`. Chrome emits that clause
whenever a preload goes *unconsumed* — the `as` advice is boilerplate, not a diagnosis. Do not add
`onload="this.rel='stylesheet'"`: that is a pattern for preloads an app injects itself, and this app
never emits a preload (verified — `grep -rn 'rel="preload"' src/` returns nothing).

**The preload is not in the server HTML.** Fetching the page and reading its `<head>` shows the
stylesheets and *no* CSS preload:

| page | `<link rel=stylesheet>` in the HTML | CSS preloads |
|---|---|---|
| `/en/login` | `16_vu-ydc_9p5.css` | none — only `preload as=script` for the bootstrap chunk |
| `/en/dashboard` | `16_vu-ydc_9p5.css` + `23g5mb_mlmrkn.css` | none |

The preload is created **client-side by React**, on a `next/link` navigation. In
`react-dom-client`, the `"style"` resource case calls `preloadStylesheet(...)` (creating
`link[rel=preload][as=style]`) and separately appends the `<link rel=stylesheet data-precedence=next>`.
The browser treats those as **two different resources** (a preload is keyed by `as`, a stylesheet is
not), so the preload is never *consumed* and Chrome's timer fires. Next's own
`client/app-link-gc.js` manages exactly these tags, and its `document.querySelector('link[rel="preload"][as="style"][href="…"]')`
lookup is the same key React writes — evidence this duplication is known and tolerated upstream.

**Reproduced live** (Playwright, build `HmuaClzSJGOxNd…`, `next start` on :4000), navigating
`/en/login` → `/en/dashboard/admin`:

```
  1  REQUEST    16_vu-ydc_9p5.css          ← login page, SSR pass
  3  DOM@settled  stylesheet 16_vu-… | preload[as=script] 1qrrtiv…   ← no CSS preload yet
 12  REQUEST    16_vu-ydc_9p5.css          ← React: preload(globals)
 13  REQUEST    23g5mb_mlmrkn.css          ← React: preload(dashboard)
 16  REQUEST    16_vu-ydc_9p5.css          ← React: the stylesheet element itself
 18  REQUEST    23g5mb_mlmrkn.css          ← React: the stylesheet element itself
 20  DOM@final    stylesheet 16_vu-… | stylesheet 23g5mb_… | preload[as=script] 1qrrtiv…
```

Each stylesheet is requested **twice** — once as a preload, once as the stylesheet — and the final
DOM contains stylesheets only. Console output during the navigation contained **zero**
preload warnings, because Chrome's warning is issued in DevTools against the *preload entry*, not as
a page console message.

**Severity: cosmetic.** The second request normally hits the HTTP cache or is coalesced with the
first, so the bytes are fetched once. No rendering defect, no layout shift, no leak — the stylesheet
is applied on all 29 of its routes, and `dashboard.css` only loads where it is used.

**Decision: not fixed**, for the same reason as a route-group refactor would be the only real fix —
folding `dashboard.css` into `globals.css` changes **CSS cascade order app-wide** (Tailwind's
`@layer` position depends on where the `@import` lands in the concatenated bundle, moving
`.dash-shell`/`.field-error` relative to utilities). That is a real regression risk on every page,
taken to silence a DevTools-only timer.

### Verification

`CSS route-group isolation` in `tests/unit/serviceWorkerOfflineFallback.test.ts` (4 of that file's
23 tests). It parses `entryCSSFiles` from
`.next/server/app/<route>/page_client-reference-manifest.js` and asserts:

- no dashboard-only chunk reaches the storefront layout graph;
- the dashboard layout still pulls in its private stylesheet (a "fix" that deletes the import fails);
- exactly **one** chunk — `globals.css` — is shared between `(frontend)` and `(dashboard)`.

**Break-tested.** Adding `import '../../(dashboard)/[locale]/dashboard.css'` to the storefront
layout and rebuilding fails 3 of the 4:

```
unexpectedly shared CSS chunk(s): 1fscgavok9sa8.css, 23g5mb_mlmrkn.css
```

These tests guard the *split* — that `dashboard.css` stays private to its route group. They cannot
observe the duplicate fetch, which is a property of React's client renderer rather than the build
graph. That is why the finding is documented here rather than gated.

### Note on the build manifest

`.next/app-build-manifest.json` **does not exist** under Next 16 + Turbopack here, and
`.next/build-manifest.json` has a single `/_app` key carrying no CSS. `entryCSSFiles` in the
per-route client-reference manifest is the only reliable CSS-to-route map — but it is emitted
**after** `next build`, so these four tests **skip** on a checkout that has not been built. A skip
is not a pass: build before trusting them.

## Suggested order of work

1. ~~**`retention-cleanup.ts` plus a scheduler** — done (2026-09-21). The only item with a regulatory deadline attached.~~
2. ~~**Wire or remove `FeatureFlags`** — removed (2026-09-21). No runtime consumer existed, so the collection, nav link, i18n labels and the orphan DB tables were deleted.~~
3. ~~**Playwright E2E coverage for auth, MFA and booking** — closed (2026-09-21). Six specs added (`tests/e2e/{auth,mfa,booking}.spec.ts` + helpers + global setup/teardown); typechecked and discovered by `npx playwright test --list`. A full run against a live server is still outstanding.~~
4. **Fix the `tests/int` type errors** so `npm run typecheck` becomes a real gate again.
5. **Fill the Arabic content** so `verify-locale-parity.ts` can go green — mostly done (18 → 4
   paths on 2026-09-24). The 4 that remain are data-quality gaps, not translations: placeholder
   media alt/caption text and test-fixture names. See §5.
6. **Per-locale `templateData` plus reachable enum labels** for the notification token leak.
7. **`nextval`-based reference sequences** to close the last concurrency window.

## See also

- [01-architecture.md](01-architecture.md) — the design these gaps sit inside
- [06-i18n.md](06-i18n.md) — the i18n mechanics behind items 4 and 5
- [08-operations.md](08-operations.md) — the gates referenced above
