# PHASED PLAN — Phase 2: Roll daisyUI across remaining frontend surfaces

## Context
Phase 1 added daisyUI and migrated the **customer-module** components (Header, forms, customer
sub-pages). The rest of the app still uses the legacy custom classes from `styles.css`
(`.btn-primary`, `.auth-form`, `.card`, `.btn-ghost`, `.search-bar`, `.listing`, `.status-pill`,
`.dashboard-section`, `.simple-list`, `.section-head`, `.chips`/`.chip`). Phase 2 migrates the
**interactive/structural** surfaces to daisyUI for visual consistency, while leaving the
purely-content marketing pages (home chips, contact, developer/location/project detail heads)
alone — those render fine via `styles.css` and are cosmetic churn to touch.

## Goal
Apply daisyUI semantic classes to: auth pages, shared card/search/pagination components,
review form, and the agent + customer dashboards. Keep `styles.css` loaded (fallback, no
regression). Verify tsc + lint + build.

## Scope (in scope)
- Auth pages: `login/page.tsx`, `register/page.tsx`, `become-an-agent/page.tsx`
  → `auth-page`→`card bg-base-100 shadow max-w-md mx-auto p-6`; `auth-form`→ flex col gap;
  inputs → `input input-bordered`; buttons → `btn btn-primary`.
- Shared components:
  - `AgentCard.tsx`, `DeveloperCard.tsx`, `LocationCard.tsx` → `card bg-base-100 shadow` (keep
    inner custom classes; the `.card` base is already defined in styles.css, so ADD
    `bg-base-100 shadow` alongside, do not remove `.card`).
  - `Pagination.tsx` → `btn btn-ghost btn-sm`.
  - `FilterPanel.tsx` → `btn btn-ghost btn-sm` (clear + mobile toggle).
  - `PropertySearchResults.tsx` → `listing-head` wrapper fine; keep `.listing`/`.listing-results`
    (layout) but the status pill → `badge`.
  - `ReviewProperty.tsx` → `btn btn-primary` / `btn btn-ghost`.
  - `SearchBar.tsx` → keep `.search-bar` (styled container) but inner inputs/select →
    `select select-bordered` / `input input-bordered`; tabs → `btn btn-sm` toggle.
- Dashboards:
  - `dashboard/agent/page.tsx` → sections → `card bg-base-100 shadow p-4`; `.status-pill`→`badge`.
  - `dashboard/customer/page.tsx` → sections → `card`; logout `<button>`→`btn btn-ghost btn-sm`.

## Out of scope (explicit)
- Home `page.tsx` `.chips`/`.chip`/`.section-head` (marketing).
- `contact`, `developers/[slug]`, `locations/[slug]`, `projects/[slug]` `.section-head`/`.chip`.
- `styles.css` rewrite — keep as fallback.

## Steps
1. Edit each in-scope file: swap legacy classes for daisyUI equivalents (additive where the
   legacy class provides layout, e.g. keep `.card` and add `bg-base-100 shadow`).
2. For auth inputs that had no styling hook, wrap in `label`/`form-control` + `input input-bordered`.

## Verify
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 new errors.
- `npm run build` → compiles (proves no class/JSX breakage); look for daisyUI CSS in output.

## Notes
- daisyUI is CSS-only → no new runtime deps.
- Additive class strategy avoids breaking `styles.css`-dependent layout (e.g. `.listing` grid).
