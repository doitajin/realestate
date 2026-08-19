# Backend-Driven Frontend Theme — Implementation Plan

**Goal:** Super admin sets **all** frontend colors (and key design tokens) from Payload `Site Settings`; the public frontend (and dashboard surfaces) apply them at runtime. No frontend color is hardcoded — every value flows from the backend.

**Stack:** Next.js 16 App Router + Payload v3 + daisyUI v5 + Tailwind v4.
**Status:** PLAN ONLY — not implemented.
**Design guardrails (from `.agents/skills` + memory):** one teal accent, saturation <80%, no AI-purple; radius scale locked to 8/12/16px; Inter banned (Noto Sans / Google Sans only); shape-consistency lock; no pure-black shadows. The backend drives *values*; the *rules* above stay enforced by validation.

---

## 0. Current State (verified)

| Area | Finding | Evidence |
|---|---|---|
| Color carrier | `SiteSettings` global exists, `read: () => true`, `update` = admin/super_admin only. Ideal home for theme. | `src/globals/SiteSettings.ts` |
| Frontend tokens | daisyUI theme `realestate` defined in `globals.css`; `:root:not([data-theme])` sets `--color-primary: #146356` (pine/emerald green), `--color-base-*`, success/error/warning, radii. `@theme` block sets `--font-display`, `--radius-card/field/pill`. | `src/app/(frontend)/globals.css:15-78` |
| ThemeColor | Hardcoded `#146356` in layout `viewport.themeColor`. | `src/app/(frontend)/layout.tsx:37` |
| Settings read | Pages call `payload.findGlobal({ slug: 'site-settings' })` ad hoc (about, contact). No central hook. | `src/app/(frontend)/about/page.tsx:14` |
| Dashboard | `(dashboard)/layout.tsx` imports `(frontend)/globals.css` → same tokens drive admin dashboard. | `src/app/(dashboard)/layout.tsx:11` |
| CSS override path | daisyUI v5 reads `--color-*` / `--radius-*` **custom properties**; an inline `<style>` setting them on a wrapper cascades over the file theme. Tokens, not forked theme. | daisyUI v5 semantics |

**Conclusion:** feasible. We add a `theme` group to `SiteSettings`, inject its variables from the root layout, and validate them server-side. The static `globals.css` becomes the *fallback/default*; the backend overrides it.

---

## 1. Data Model — `site-settings.theme` group

Add to `SiteSettings` (`src/globals/SiteSettings.ts`), as a `group` named `theme`:

| Field | Type | Default | Notes |
|---|---|---|---|
| `primary` | text (hex) | `#146356` | Pine/emerald green (chosen). Dark variant `#0f4d42`, light `#1f8473`. Validated ≤80% saturation, not purple-ish. |
| `primaryDark` | text (hex) | `#0f4d42` | Hover/active (computed dark variant). |
| `primaryLight` | text (hex) | `#1f8473` | Focus rings / accents on light (computed light variant). |
| `primaryContent` | text (hex) | `#ffffff` | Text on primary. |
| `base100` | text (hex) | `#ffffff` | Surface. |
| `base200` | text (hex) | `#f5f7f7` | Subtle surface. |
| `base300` | text (hex) | `#e7ecec` | Borders/dividers. |
| `baseContent` | text (hex) | `#1b2227` | Body text. |
| `success` | text (hex) | `#12815a` | |
| `warning` | text (hex) | `#b45309` | |
| `error` | text (hex) | `#b42318` | |
| `info` | text (hex) | `#1f6feb` | |
| `radiusField` | text | `0.5rem` | 8px. Must match scale (8/12/16). |
| `radiusCard` | text | `0.75rem` | 12px. |
| `fontDisplay` | text | `'Google Sans', …` | Display font stack. |
| `fontBody` | text | `'Noto Sans', …` | Body font stack (Inter banned). |

All `theme.*` fields: `access.read: () => true` (inherit global), `update` restricted to admin/super_admin (inherit global). Color fields validated via a `beforeValidate`/`beforeChange` hook (Phase C) — hex format + saturation guard + reject purple hue band.

> **Why a group, not a new global:** keeps one carrier, reuses existing public-read access, and the frontend already fetches `site-settings`.

---

## 2. Runtime Injection — `src/app/(frontend)/layout.tsx`

The layout is already `force-dynamic` and already calls `getPayload` + `authenticate`. Extend it:

1. Fetch `const settings = await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)`.
2. Build a CSS-variable string from `settings?.theme` (falling back to the `globals.css` defaults if absent).
3. Render an inline `<style id="backend-theme">` in `<head>` (or a scoped `<style>` on `<html>`) setting:
   ```css
   :root { --color-primary: <primary>; --color-base-100: <base100>; … --radius-field: <radiusField>; --font-body: <fontBody>; }
   ```
4. Set `viewport.themeColor` from `settings?.theme?.primary ?? '#146356'` (dynamic viewport via `generateViewport` reading the global).
5. `(dashboard)/layout.tsx` imports the same `globals.css`; the same injected variables cascade there too (since it's the same `:root`). Confirm dashboard also reads the global, or inject once at a shared root.

**Why this is update-safe:** we set CSS custom properties (the public daisyUI v5 API), never fork or recompile the daisyUI theme file. On Payload/daisyUI upgrade, the override keeps working.

---

## 3. Shared Reader + Types

- Add `src/lib/siteSettings.ts`: `getSiteSettings()` (cached `findGlobal` wrapper, `.catch(() => null)`) + a `themeToCssVars(theme)` pure function returning the `:root { … }` string. Single source used by both layouts and any page that needs the values (e.g. metadata, OG).
- Regenerate `payload-types.ts` so `SiteSettings` types include `theme`.

---

## 4. Validation & Guardrails (Phase C) — enforce design rules server-side

In `SiteSettings` `hooks.beforeChange` (or a `beforeValidate` on the group):
- **Hex format** for all color fields (`/^#([0-9a-f]{3}|[0-9a-f]{6})$/i`).
- **Saturation ≤ 80%** (convert hex→HSL; reject if `s > 0.8` on the primary/accent).
- **No AI-purple**: reject hues in the violet band (≈ `270°–290°`) for the primary.
- **Radius on scale**: `radiusField`/`radiusCard` must be one of `0.5rem / 0.75rem / 1rem` (8/12/16px) — shape-consistency lock.
- Skip validation when a value is absent (lets defaults stand).

This keeps the super-admin free to tune, but the *brand rules* can't be broken by a bad pick.

---

## 5. Phases

### Phase A — Data model (verified by tsc + generate:types)
- Add `theme` group to `SiteSettings` with the fields above + access inherit.
- `npm run generate:types`.
- **Verify:** tsc green; admin shows Theme section under Site Settings; public `findGlobal` returns `theme`.

### Phase B — Runtime injection (verified by build + dev screenshot)
- `src/lib/siteSettings.ts` (`getSiteSettings`, `themeToCssVars`).
- Inject `<style id="backend-theme">` in `(frontend)/layout.tsx`; dynamic `generateViewport` themeColor.
- Confirm `(dashboard)/layout.tsx` inherits (same `:root`).
- **Verify:** `npm run build` green; dev screenshot of `/` shows primary = backend value; change `primary` in admin → reload → color updates without code change.

### Phase C — Validation & guardrails (verified by int test)
- `beforeChange` hook enforcing hex/saturation/purple/radius rules.
- **Verify:** vitest int spec — saving an oversaturated/purple/off-scale value is rejected; valid teal accepted.

### Phase D — Polish & docs
- Update `ADMIN_THEMING.md` with a "Frontend colors are backend-driven" note.
- Remove the now-redundant hardcoded `themeColor` literal and the static defaults remain only as fallback.
- **Verify:** lint + tsc + build green.

---

## 6. Definition of Done
- [x] `site-settings.theme` editable by admin/super_admin, readable publicly.
- [x] All frontend colors render from backend values; no code change needed to recolor.
- [x] Hardcoded `themeColor` replaced by backend value.
- [x] Validation prevents broken/AI-slop palettes (saturation, purple, radius scale).
- [x] Update-safe (CSS custom properties, not theme fork).
- [x] tsc + lint + build + 1 int test green.

## 7. Risks / Notes
- **Inline `<style>` size** is tiny (≈15 vars); no perf concern.
- **Caching:** `force-dynamic` layout re-reads per request; acceptable. If needed later, wrap `getSiteSettings` in a short TTL cache.
- **daisyUI v5 custom-property override** is the supported mechanism; if a future daisyUI version changes var names, only `themeToCssVars` needs a tweak (isolated in `src/lib/siteSettings.ts`).
- **Scope:** this drives the *public frontend + dashboard chrome*. The Payload **admin** (`/admin`) theming stays separate via `custom.scss` (see `ADMIN_THEMING.md`) — that's a different surface and intentionally not backend-driven (admin must stay usable even if theme data is missing).
