# Plan: Use Payload `meta.title` / `meta.description` on entity detail pages

## Context (corrected audit)

The user's previous audit (the one I wrote earlier) was wrong: I said no collection had SEO fields. In fact:

- `@payloadcms/plugin-seo` is installed (`package.json:39`) and registered in `src/payload.config.ts:236-249` with `collections: ['properties', 'projects', 'developers']` and a `generateTitle` callback that returns `Real Estate | <title>`.
- The plugin auto-injects a `meta: { title, description, image }` group (and a `preview` tab) onto each listed collection. Confirmed in generated types `src/payload-types.ts`:
  - `Developer.meta` at line 533‑536
  - `Location.meta` at line 651‑654 (also injected — see "Locations caveat" below)
  - `Property.meta` at line 1426‑1429
  - `Project.meta` (interface starts at line 544, `meta` injected by the plugin)
- The admin import map wires the plugin's `OverviewComponent`, `MetaTitleComponent`, `MetaDescriptionComponent`, `PreviewComponent` (`src/app/(payload)/admin/importMap.js:4-7,46-49`), so editors see the SEO tab in the admin UI.
- **The frontend ignores `entity.meta` entirely.** The three dynamic detail pages construct titles from the entity's display field and descriptions from `shortDescription` / `description`:
  - `src/app/(frontend)/properties/[slug]/page.tsx:36-40`
  - `src/app/(frontend)/projects/[slug]/page.tsx:36-40`
  - `src/app/(frontend)/developers/[slug]/page.tsx:27-32`
- The shared metadata builder `src/lib/siteSettings.ts:140-193` (`buildPageMetadata`) already supports an optional `image` arg and falls back to the `seo-settings` global for everything else — so it is ready to receive curated `meta` values with no changes required.

## Locations caveat

`Location` (`src/collections/Locations.ts`) is not in the plugin's `collections` list, but `payload-types.ts:651-654` shows `Location.meta`. This is either (a) a stale generated type from a previous run, or (b) the plugin injects `meta` into all collections by default when `collections` is not provided, and the explicit list is a no-op here. Implementation must verify by reading `Locations.ts` and re‑running `payload generate:types`. If the field is genuinely missing, the fix is to add `'locations'` to `seoPlugin({ collections: [...] })` in `payload.config.ts:237`. The frontend `locations/[slug]/page.tsx` will be updated to read `location.meta` in the same pass, mirroring the other three pages.

## Decision

**Precedence (confirmed with user): `meta → entity display field → global SEO default`.**

- `title`: `meta.title || entity.title || entity.name || humanized fallback`
- `description`: `meta.description || shortDescription || description || global defaultDescription`
- `image` (Open Graph + Twitter card): `meta.image → entity primary/cover image → global defaultOGImage`

This guarantees editors' curated SEO values win, but every page still has a working `<title>` and `<meta name="description">` even on entities where the SEO tab is empty — no regressions to existing pages that already rank.

## Affected files

Frontend (only — no Payload schema changes unless the Locations caveat applies):
- `src/app/(frontend)/properties/[slug]/page.tsx` — update `generateMetadata` to read `prop.meta.title`, `prop.meta.description`, `prop.meta.image` first; ensure the `find` uses `depth: 2` (already does) so `meta.image` resolves to a `Media` document; add a `description` field on the property's primary media fallback if the entity has no `meta.image`.
- `src/app/(frontend)/projects/[slug]/page.tsx` — same pattern. Currently ignores `shortDescription` for the description; fix that fallback chain in the same edit.
- `src/app/(frontend)/developers/[slug]/page.tsx` — same pattern. Bump `depth` in the metadata query from `0` to `2` so `meta.image` resolves.
- `src/app/(frontend)/locations/[slug]/page.tsx` — same pattern, **if and only if** the Locations caveat is resolved (see above).

Optional Payload config (only if Locations caveat is "field missing"):
- `src/payload.config.ts:237` — add `'locations'` to `seoPlugin({ collections: [...] })`. Then run `pnpm payload generate:types` and a migration.

## Tasks (ordered)

1. **Confirm the Locations caveat.** Open `src/collections/Locations.ts` and `src/payload.config.ts:235-249`. Decide: (a) plugin already injects → only frontend change, or (b) explicitly add `'locations'` to the plugin config + regenerate types + migrate.
2. **Update `src/app/(frontend)/properties/[slug]/page.tsx:34-42`** (in `generateMetadata`):
   - Read `(prop as any).meta?.title`, `(prop as any).meta?.description`, `(prop as any).meta?.image`.
   - `title = locText(meta?.title) || locText(prop.title) || 'Exclusive Property'`
   - `description = locText(meta?.description) || locText(prop.shortDescription) || locText(prop.description)`
   - `image = mediaUrl(meta?.image) || primaryCoverImage(prop) || null`
   - Pass `{ title, description, image, path: '/properties/${slug}' }` to `buildPageMetadata`.
3. **Update `src/app/(frontend)/projects/[slug]/page.tsx:34-41`** the same way. Restore `shortDescription` as a description fallback (current code drops it). Use the project's primary image as the OG fallback.
4. **Update `src/app/(frontend)/developers/[slug]/page.tsx:15-32`** the same way. Change `depth: 0` → `depth: 2` in the `find` inside `generateMetadata` so `meta.image` resolves; keep the page body's `find` at `depth: 1` (or bump to `2` for consistency — out of scope unless trivial).
5. **(If Locations caveat is "field missing")** edit `src/payload.config.ts:237` to add `'locations'` to the `collections` array, then run `pnpm payload generate:types` and `pnpm payload migrate`. Update `src/app/(frontend)/locations/[slug]/page.tsx:44-49` to read `location.meta.title/description/image` with the same precedence.
6. **Add a tiny helper** in `src/lib/siteSettings.ts` (or a new `src/lib/seo.ts` if cleaner) named `extractEntitySeo(entity)` that returns `{ title, description, image }` by applying the precedence chain and the existing `mediaUrl` resolver. Reuse from all three pages so the rules live in one place. This is the recommended refactor — it makes the precedence obvious and prevents the same bug recurring on future collections.
7. **Verify:**
   - `pnpm lint`
   - `pnpm typecheck` (or `tsc --noEmit`)
   - `pnpm payload generate:types` (must be a no-op)
8. **Manual smoke test:** for one property, one project, and one developer:
   - With `meta.title` empty → rendered `<title>` matches the entity's display title (current behavior).
   - With `meta.title` set → rendered `<title>` matches the curated value.
   - With `meta.description` set → matches.
   - With `meta.image` set → `<meta property="og:image">` matches the media URL.
   - Without `meta` at all → falls back to the site‑wide `seo-settings` global.
9. **Optional follow-up (out of scope here, mention to user):** the plugin's `generateTitle` callback in `src/payload.config.ts:238-241` always returns `Real Estate | <title>`, which is shown in the SEO plugin's preview tab but **does not** affect what the frontend renders. The frontend just receives `meta.title` as a plain string. No change required; flag for review.

## Risks

- **Type drift:** the implementation agent must regenerate types after any Payload config change, otherwise the `as any` casts in the three pages can be replaced with typed access (recommended but not required).
- **Empty `meta.image` on existing data:** the fallback chain in task 6 must return `null` (not an empty string) so `buildPageMetadata` does not pass an empty `og:image`. The current `mediaUrl` helper already returns `null` for falsy input, so the chain is safe.
- **Locations migration:** if the caveat requires a Payload migration, run on dev DB first, then plan prod migration. Add a brief changelog entry.
- **Preview tab noise:** the SEO plugin also adds a `Preview` field to each collection; that is purely admin UI and is harmless.

## Validation

- Build: `pnpm build` (catches type errors that `tsc --noEmit` may miss in app-router pages).
- Lint: `pnpm lint`.
- E2E (if present): `pnpm test:e2e` — the project has Playwright tests; add or extend one that asserts `<title>` and `<meta name="description">` on a property detail page.

## Out of scope

- Changing the plugin's `generateTitle` callback in `src/payload.config.ts:238-241`.
- Adding `meta` to collections outside the three plugin-listed ones (Locations decision pending verification; Agents is intentionally excluded — no entity detail page).
- Static marketing pages (`/about`, `/contact`, etc.) and Home — those have no entity and no SEO field to consume.
- Dashboard pages — already broken in the prior audit, separate ticket.
