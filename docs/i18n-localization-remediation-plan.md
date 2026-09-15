# i18n Localization Remediation Plan — projects, developers, properties

> Status: **proposed** — not started
> Created: 2026-09-15
> Supersedes the content scope of `i18n-hardcoded-audit.md` (that audit covered
> `src/collections/` only; the frontend component layer was never in scope).

---

## 1. Problem statement

The Arabic locale is fully wired at the infrastructure level but produces an
English experience end to end. Three independent defects stack up:

| # | Defect | Layer | Evidence |
| :- | :--- | :--- | :--- |
| A | 13 content fields are not marked `localized: true` | Payload schema | `src/collections/{Projects,Properties,Developers}.ts` |
| B | Zero Arabic content exists in the database | Data | `_locales` tables contain `en` rows only (7 / 4 / 5) |
| C | Detail-page components render hardcoded English | Frontend | `ProjectDetail.tsx`, `PropertyDetail.tsx`, 15 more |

**A and B are prerequisites for C, but C is the largest workstream.** Fixing A
and B alone yields Arabic content inside English section chrome — a visibly
broken page, arguably worse than today's consistent English.

### What is already correct — do not touch

- Locale config: `locales: [en, { ar, rtl: true }]`, `defaultLocale` and
  `fallbackLocale` = `en` (`src/payload.config.ts` L324-331).
- Admin UI labels, descriptions, tab labels and select-option labels — all
  1424 keys resolve to complete `{ en, ar }` pairs via `src/i18n/index.ts`.
- Frontend route plumbing — pages pass `locale` into `payload.find(...)`.
- SEO fields (`meta_title`, `meta_description`) are already localized.

---

## 2. Scope

**In scope**

- `src/collections/Projects.ts`, `src/collections/Properties.ts`,
  `src/collections/Developers.ts`
- `src/i18n/collections.{en,ar}.json`
- `messages/{en,ar}.json`
- `src/components/project/**`, `src/components/property/**`, and the shared
  primitives they depend on
- One new migration in `src/migrations/`
- `scripts/seed-arabic.ts` (extend)

**Out of scope — requires a separate decision, see §8**

- `properties.address.*` (`city`, `wilayat`, `governorate`, …) — these are match
  keys in `src/lib/propertyPreferenceMatch.ts`. Localizing them silently breaks
  saved-search preference matching unless that query becomes locale-aware.
- `customFieldValues` — a plain `json` column; per-property custom values cannot
  be localized without a schema redesign.
- Identifier and URL fields (`slug`, `reference`, `externalReference`,
  escrow/MOHUP numbers, `virtualTourUrl`). These should stay single-valued.
- Internal-only fields (`internalTitle`, `internalNotes`, `rejectionReason`,
  `statusHistory.*`). Localizing them is churn with no user-facing benefit.

---

## 3. Workstream 1 — Schema flags and migration

### 3.1 Field changes

**`src/collections/Projects.ts`**

| Field | Line | Change |
| :--- | ---: | :--- |
| `milestones[].phase` | 328 | add `localized: true` |
| `milestones[].title` | 333 | add `localized: true` |
| `milestones[].timeframe` | 355 | add `localized: true` |
| `milestones[].description` | 360 | add `localized: true` |
| `floorPlans[].title` | 439 | add `localized: true` |
| `customHighlights[].title` | 514 | add `localized: true` |
| `customHighlights[].description` | 531 | add `localized: true` |

**`src/collections/Properties.ts`**

| Field | Line | Change |
| :--- | ---: | :--- |
| `address.landmark` | 515 | add `localized: true` |
| `propertyMedia[].altText` | 1185 | add `localized: true` |
| `videos[].caption` | 1219 | add `localized: true` |
| `floorPlans[].title` | 1249 | add `localized: true` |
| `floorPlans[].floor` | 1262 | add `localized: true` |

**`src/collections/Developers.ts`**

| Field | Line | Change |
| :--- | ---: | :--- |
| `name` | 40 | add `localized: true` — **highest-impact single change** |

> `Developers.name` is `required` and the `useAsTitle`. Once localized it is no
> longer written to the `developers` table, so its `NOT NULL` constraint must be
> relaxed or inserts break on a freshly migrated database. This is the same trap
> documented for `users.name` in migration `20260909_121500`.

### 3.2 Migration mechanics

Payload's Postgres adapter stores localized fields in a sibling
`<table>_locales` table. Marking an existing field localized **moves the column
and therefore requires a data backfill** — without it the existing English text
is orphaned and the highlights render blank.

**Precedent to copy:** `properties_property_media_locales` already exists in this
database and is the exact shape needed for an array-nested localized field:

```
caption      character varying NULL
id           integer           NOT NULL   (PK)
_locale      enum__locales     NOT NULL
_parent_id   character varying NOT NULL   (FK -> parent array table.id, ON DELETE CASCADE)
```

**Rows that must be backfilled** (measured against the dev database):

| Table | Rows | Field(s) moving |
| :--- | ---: | :--- |
| `projects_custom_highlights` | 12 | `title`, `description` |
| `properties_property_media` | 16 | `alt_text` |
| `properties_floor_plans` | 1 | `title`, `floor` |
| `developers` | 5 | `name` |
| `projects_floor_plans` | 0 | `title` |
| `projects_milestones` | 0 | `phase`, `title`, `timeframe`, `description` |
| `properties_videos` | 0 | `caption` |
| **Total** | **34** | |

**Approach — hand-written migration, following the existing convention.**
`src/migrations/` already contains 24 migrations, several explicitly hand-written
because `payload migrate:create` diffs the entire database and opens interactive
prompts for unrelated enums. Note also that `push` is disabled unless
`PAYLOAD_DB_PUSH=true` (`src/payload.config.ts` L378), so schema drift is never
applied implicitly.

Each migration must be idempotent (`IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`)
and must run in this order:

1. Create `<table>_locales` with `title` / `description` / `_locale` /
   `_parent_id`, PK on `id`, FK to the parent array table with
   `ON DELETE CASCADE`.
2. `INSERT ... SELECT` the existing values with `_locale = 'en'`.
3. Only then relax the source column (`ALTER COLUMN ... DROP NOT NULL`).
4. Write a `down()` that reverses all of the above.

> **Take a `pg_dump` before running the migration.** Steps 1-2 are additive and
> reversible; step 3 is the destructive one.

### 3.3 Catalog keys

`customHighlights.title` / `.description` and the other newly-localized array
subfields currently have no entries in `src/i18n/collections.{en,ar}.json` and
rely on Payload's built-in auto-label translation. Add explicit keys for
consistency with the rest of the file:

```
collections.projects.fields.customHighlights.title
collections.projects.fields.customHighlights.description
collections.projects.fields.milestones.phase        (etc.)
collections.projects.fields.floorPlans.title
collections.properties.fields.floorPlans.floor
collections.properties.fields.propertyMedia.altText
collections.properties.fields.videos.caption
collections.properties.fields.address.landmark
collections.developers.fields.name                  (already present)
```

---

## 4. Workstream 2 — Arabic content

`scripts/seed-arabic.ts` currently covers 7 properties (`title`,
`shortDescription`, `description`) and 16 locations (`name`). It has never been
run. Extend it to cover, in priority order:

1. **Developers** — `name` for all 5, plus `description` (currently `NULL` even
   in English).
2. **Projects** — `name`, `shortDescription`, `description`, `addressLine` for
   all 4, plus the 12 `customHighlights` (`title` + `description`) and
   `milestones` once populated.
3. **Properties** — `shortTitle`, `addressLine`, `furnishingDescription`,
   `propertyMedia[].altText` (16 rows), `floorPlans[].title` (1 row),
   `address.landmark`.
4. **Taxonomies** — `amenities`, `features`, `propertyTypes`, `propertySubtypes`,
   `utilities`, `documentTypes`, `amenityCategories`, `featureCategories`. These
   are all already `localized: true`, so only data is missing. They feed the
   filter chips and badge lists, so gaps here are highly visible.

The script must be idempotent and must not clobber existing English values — it
reads the current doc, spreads the existing value, and adds `ar` (the pattern
already used at `scripts/seed-arabic.ts` L23-28).

> Note: a bare `tsx` run does not load `.env`. Prefix with
> `set -a && . ./.env && set +a`.

---

## 5. Workstream 3 — Frontend rendering

This is the largest and highest-risk workstream. Of 141 `.tsx` files under
`src/components/`, **78 do not import `next-intl`**.

### 5.1 Correctness bugs (fix regardless of translation work)

**`src/components/property/AmenityFeatureBadges.tsx`** — the highlights render
the raw value while the sibling badges on the same component go through
`locText()`:

```tsx
// L55 / L57 — currently raw, will print [object Object] once localized
<h3>{highlight.title}</h3>
<p>{highlight.description}</p>

// L77 / L98 — correct pattern, already in this file
<span>{locText(f.name) || (typeof f.name === 'string' ? f.name : '')}</span>
```

This is a latent bug today and a certain one after Workstream 1. Fix it first.

### 5.2 Untranslated detail-page components

Components on the property/project detail path that render user-visible English
with no translation lookup:

`PropertyDetail.tsx`, `PropertyFactSheet.tsx`, `PropertyHeader.tsx`,
`PropertyStatStrip.tsx`, `PropertyOverviewSection.tsx`,
`PropertyLocationSection.tsx`, `PropertyDocumentList.tsx`, `MediaEmbedList.tsx`,
`FloorPlanList.tsx`, `AmenityFeatureBadges.tsx`, `ProjectTimeline.tsx`,
`ProjectHeader.tsx`, `ProjectFactSheet.tsx`, `ProjectStatStrip.tsx`,
`ProjectSitePlanSection.tsx`, `ProjectMobileBar.tsx`

Concrete examples in `ProjectDetail.tsx`:

| Line(s) | Hardcoded |
| ---: | :--- |
| 96 | `'Luxury Residential Units'` |
| 98 | `'Under Development'` |
| 100-105 | `ownershipLabels` map (4 labels) |
| 130 | `'Units'` |
| 133 | `'VIP Release'` |
| 136-137 | breadcrumbs `'Home'` / `'Projects'` |
| 222-224 | `"Lifestyle & Amenities"`, `"Community Features & Specifications"`, `"Included Amenities & Master Features"` |
| 234-235 | `"Immersive Experience"`, `"360° Virtual Walkthrough"` |
| 241-247 | `"Development Status"`, `"Construction Timeline & Progress"`, + 1 paragraph |
| 266-268 | `"Location & Connectivity"`, `"Masterplan Coordinates"`, + 1 paragraph |
| 277-279 | `"Inventory Collection"`, `Available Residences in {name}` |

`ProjectDetail.tsx` imports `getTranslations` and calls `t()` exactly twice
(L289-290, empty state only). `PropertyDetail.tsx` does not import it at all.

### 5.3 Method

1. Add the missing keys to `messages/{en,ar}.json` under the existing `projects`
   and `properties` namespaces. Both files currently have 38 namespaces at
   parity — keep it that way.
2. Convert leaf components to `getTranslations('<ns>')` (server components) or
   `useTranslations('<ns>')` (client components). Several of these files are
   client components — check `'use client'` before choosing the hook.
3. Remove the English prop defaults from `AmenityFeatureBadges` and similar
   components; resolve them inside the component from the catalog instead. A
   prop default that is an English literal is a trap — it silently survives
   call-site cleanup.
4. Replace `ownershipLabels` and similar in-component lookup maps with catalog
   keys (`status.freehold`, `status.gccOnly`, …). Note `src/i18n/messages.*.json`
   is a legacy duplicate of `messages/*.json` — **both copies must be updated**,
   or keep only the one next-intl actually loads.

---

## 6. Verification gates

**Be realistic about what is available.** This working tree has **no `tests/`
directory**, so `playwright.config.ts`, `vitest.config.mts` and
`vitest.unit.config.mts` all match nothing. `npx vitest run` printing "No test
files found, exit 1" is an empty-tree artefact, not a config problem.

Available gates:

| Gate | Command | Covers |
| :--- | :--- | :--- |
| Types | `npx tsc --noEmit` | all TS changes |
| Lint | `npx eslint <changed files>` | style + obvious bugs |
| Config boot | `npm run generate:importmap` | field config validity — catches a malformed `localized` change |
| Migration | `node dbcheck.cjs` / `dbcheck-schema.cjs` | table + column presence |
| Locale data | ad-hoc `pg` query against `_locales` | en/ar row parity |
| Manual | `npm run dev` → `/ar/projects/<slug>` | the actual outcome |

**Caution:** `docs/i18n-hardcoded-audit.md` cites six verification scripts
(`count-hardcoded-i18n.mjs`, `extract-i18n-labels.mjs`, `merge-i18n-labels.mjs`,
`verify-i18n-extraction.mjs`, `verify-i18n-references.mjs`,
`verify-collection-labels.ts`). **None of them exist in this working tree** —
`scripts/` contains only `delete-all-data.ts`, `seed-arabic.ts` and
`seed-oman.ts`. Do not plan around them unless they are restored. Either
re-create them or treat the audit doc as a historical record.

Recommended additions:

- A `scripts/verify-locale-parity.ts` that boots Payload and asserts every
  localized field in the three collections has an `ar` value — this is the
  regression gate that would have caught defect B.
- A `scripts/count-hardcoded-strings.mjs` scoped to `src/components/`, mirroring
  the collections-only audit that already ran.

---

## 7. Phasing

| Phase | Content | Risk | Notes |
| :--- | :--- | :--- | :--- |
| **0** | Fix `AmenityFeatureBadges` raw render (L55/L57) | Low | Standalone correctness fix, no schema change. Ship alone. |
| **1** | `Developers.name` → localized + migration + backfill 5 rows | Medium | Smallest complete vertical slice. Proves the migration pattern end to end. |
| **2** | Extend `seed-arabic.ts` to developers, projects, properties, taxonomies | Low | Pure data. Verifiable by querying `_locales`. |
| **3** | Remaining schema flags (Projects 7 fields, Properties 5 fields) + migration | Medium | `projects_custom_highlights` (12 rows) and `properties_property_media` (16 rows) need backfill. |
| **4** | `messages/{en,ar}.json` keys + translate detail-page components | High | Largest surface. Split per component; ship incrementally. |
| **5** | Verification scripts + update `i18n-hardcoded-audit.md` | Low | Close the loop so this does not regress. |

Phases 1-3 are the "make the CMS able to hold Arabic" work. Phase 4 is the
"make the site actually Arabic" work, and it is bigger than 1-3 combined.

**If only one phase ships:** do Phase 0 + Phase 1. A correct developer name in
Arabic on the project page is worth more than a half-translated page.

---

## 8. Open decisions

1. **`properties.address.*`** — localize and make `propertyPreferenceMatch.ts`
   locale-aware, or leave English-only and accept English addresses on `/ar`?
   Currently they are only consumed as query match keys, never rendered, so
   leaving them is defensible.
2. **`customFieldValues`** — accept that per-property custom values are
   single-language, or redesign to a localized json shape?
3. **`expectedCompletionDate`** (`projects`, free text) and **`escrowBank`**
   (proper noun) — localize or leave?
4. **Legacy catalog duplication** — `messages/*.json` and
   `src/i18n/messages.*.json` are two copies. Pick one before adding ~80 new
   keys to both.
5. **Restore the missing audit tooling**, or rewrite the audit doc to match
   reality?

---

## 9. Risk register

| Risk | Severity | Mitigation |
| :--- | :--- | :--- |
| Migration orphans existing English text (34 rows) | **High** | Backfill in the same transaction before relaxing `NOT NULL`; `pg_dump` first; verify row counts after |
| `Developers.name` `NOT NULL` breaks inserts after localization | **High** | Relax constraint in the same migration (precedent: `users.name`, migration `20260909_121500`) |
| Arabic pages render Arabic content inside English chrome | **High** | Do not ship Phase 1-3 to `/ar` without at least Phase 4's headings |
| Legacy catalog copy drifts | Medium | Resolve decision 4 before Phase 4 |
| No automated test coverage for any of this | Medium | Manual `/ar` walkthrough per phase; add the parity script in Phase 5 |
| Missing tooling cited by existing docs | Medium | Do not trust `i18n-hardcoded-audit.md`'s "RESOLVED" claim for the frontend; it never covered it |
