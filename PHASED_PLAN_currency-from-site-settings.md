# Plan: Currency from Site Settings not reflected on the frontend

> **Status:** PLAN ONLY — no code / git changes made yet (user said "plan it").
> **Goal:** Make price/cost displays across the app follow the currency configured in
> **Globals → Site Settings → Currency tab**, live, without a server restart.

---

## 1. Root cause (diagnosed, not yet fixed)

The currency IS read from Site Settings in two places (`loadCurrencyConfig()` in
`src/lib/format.ts` and `resolveCurrency()` in `src/services/property.service.ts`),
and `formatPrice()` already uses that config. **But the resolved config is only
populated when code actually calls `loadCurrencyConfig()`**, and that call is missing
on most price-rendering routes. Result: `formatPrice()` sees `cachedCurrency === null`
and falls back to the hard-coded `FALLBACK` (`OMR`, no symbol, 0 decimals) — so editing
Site Settings (code, symbol, decimals, separators, position) has no visible effect.

### Why the cache stays empty on most pages

`loadCurrencyConfig()` is called in **only two module bodies**:
- `src/app/(frontend)/layout.tsx:22`
- `src/app/(dashboard)/layout.tsx:28`

Both are **module-top-level `loadCurrencyConfig()` calls**. In Next.js App Router,
module-level code in a route module runs during the module evaluation that happens
**when that specific route is imported/rendered**. That works for routes that import
their root layout's module graph eagerly — but it is fragile and **does not cover the
pages that actually render prices**. Confirmed missing callers:

| Route (server component) | Renders prices | Warms cache? |
|---|---|---|
| `(frontend)/layout.tsx` | no (shell only) | yes (module-level) |
| `(frontend)/properties/[slug]/page.tsx` | **yes** (`formatPrice` @169,183) | **NO** |
| `(frontend)/projects/[slug]/page.tsx` | **yes** (@127,131,443) | **NO** |
| `(frontend)/page.tsx` (home) | via `PropertyCard`/`SearchBar` | **NO** |
| `(dashboard)/dashboard/agent/*`, `customer/*` | **yes** | **NO** |
| `favorites/page.tsx`, `saved-searches/page.tsx` | **yes** | **NO** |

### Client components make it worse

`PropertyCard`, `PropertySearchResults`, `SearchBar`, `ProfileForm` are `'use client'`.
Their `formatPrice()` runs in the **browser**, where the server-side `cachedCurrency`
module state is never populated → always `FALLBACK` (OMR). So even pages that DO warm
the cache lose it once the component tree crosses into a client component.

### Also: stale `'OMR'` literals chain the field back in

Even when the cache is populated, several call sites pass `?? 'OMR'`:
- `properties/[slug]/page.tsx:169,183` → `p.currency ?? 'OMR'`
- `projects/[slug]/page.tsx:127,131,443` → `project.currency ?? 'OMR'`
- `favorites/page.tsx:37` → `p.currency ?? 'OMR'`

`formatPrice` ignores `currency` when the resolved config has a `code`, **but** if the
cache is empty the code path falls back through `currency ?? 'OMR'` — i.e. the literal
keeps OMR alive on the broken paths. These should drop the `?? 'OMR'`.

---

## 2. The fix (3 changes, no DB migration needed)

### Change A — Guarantee the currency cache is warmed on every price-rendering request
Make warming explicit and route-independent instead of relying on fragile
module-level calls in the root layouts.

- In `src/lib/format.ts`, add an **async `getCurrency()`** helper that returns the
  resolved config and internally awaits `loadCurrencyConfig()` if not yet cached:
  ```ts
  export async function getCurrency(): Promise<ResolvedCurrency> {
    return loadCurrencyConfig()
  }
  ```
- Give `formatPrice()` an **optional async-friendly path**: keep the sync signature for
  client components (they use `FALLBACK` intentionally — see Change C), but change the
  **server call sites** to await `getCurrency()` once at the top of the page and pass
  the resolved values into `formatPrice` (or read `cachedCurrency` after awaiting).
  Simplest robust approach: have each price-rendering **server** page call
  `await loadCurrencyConfig()` near the top (right next to its existing
  `getPayload(...)` / `authenticate(...)` calls). This is cheap (cache hit after first
  call per process) and removes dependence on the root layout.

  Pages to add `await loadCurrencyConfig()` to:
  - `src/app/(frontend)/properties/[slug]/page.tsx`
  - `src/app/(frontend)/projects/[slug]/page.tsx`
  - `src/app/(frontend)/page.tsx`
  - `src/app/(frontend)/favorites/page.tsx`
  - `src/app/(dashboard)/dashboard/agent/page.tsx`
  - `src/app/(dashboard)/dashboard/agent/properties/page.tsx`
  - `src/app/(dashboard)/dashboard/agent/leads/[id]/page.tsx`
  - `src/app/(dashboard)/dashboard/customer/page.tsx`
  - `src/app/(dashboard)/dashboard/customer/enquiries/page.tsx`
  - `src/app/(dashboard)/dashboard/customer/saved-searches/page.tsx`
  - (the two root layouts already call it — leave them, they're harmless)

### Change B — Remove the `?? 'OMR'` literals so the configured code wins
In server pages, drop the per-property `?? 'OMR'` so `formatPrice` relies solely on the
resolved Site Settings config (which is now guaranteed populated by Change A):
- `properties/[slug]/page.tsx`: `formatPrice(p.price, p.currency)` (line 169) and
  `formatPrice(p.originalPrice, p.currency)` (line 183) — the `p.currency` arg is now a
  no-op/last-resort; keep passing it but drop the `?? 'OMR'`.
- `projects/[slug]/page.tsx` (lines 127, 131, 443): drop `?? 'OMR'`.
- `favorites/page.tsx` (line 37): `p.currency` mapping already drops `?? 'OMR'` there
  — change `p.currency ?? 'OMR'` to just `p.currency`.

> Note: `property.currency` (from `toPublicProperty` in `property.service.ts`) still
> exists on the DTO and is a harmless last-resort fallback inside `formatPrice`
> (`code = cfg.code || currency || 'OMR'`). Leaving the DTO field avoids a larger
> refactor; the real fix is guaranteeing `cfg.code` is populated.

### Change C — Client components: render currency server-side, not in the browser
`PropertyCard` / `PropertySearchResults` / `SearchBar` / `ProfileForm` run `formatPrice`
in the browser where the server cache is empty. Two clean options (pick one):

- **Option C1 (preferred, minimal):** Since these are rendered by **server pages** that
  now warm the cache, the `formatPrice` call happens *during SSR* (server component
  renders client component with already-formatted string? No — client component still
  re-runs its body in the browser). Actually because they are `'use client'`,
  `formatPrice` executes in the browser on hydration → empty cache → OMR.
  **Fix:** compute the formatted price string in the **server page** (cache warmed) and
  pass it as a prop, OR make `formatPrice` in client context read from a
  server-provided currency (via a React context / a `data-currency` attribute).
- **Option C2 (robust):** Introduce a small `CurrencyProvider` (server component) that
  reads `await loadCurrencyConfig()` once and provides the resolved config through React
  context to all descendants (including client components). Client components call a
  `useCurrency()` hook (or a context-aware `formatPrice` wrapper) instead of the bare
  module cache. This eliminates the server/browser split entirely and is the durable fix.

**Recommendation:** implement Change C2 (context provider) — it removes the entire class
of "cache empty in browser" bugs and is the smallest correct surface going forward.
`PropertyCard`, `PropertySearchResults` consume it; `SearchBar`/`ProfileForm` already
receive `currencyCode` as a prop from server pages (which would read it from the same
provider), so they're covered once the pages pass the resolved code.

---

## 3. Verification (must pass before claiming done)

1. **Unit/behaviour:** In Site Settings → Currency, set code `AED`, symbol `د.إ`,
   position `after`, decimals `2`. Hard-refresh a property detail page and the home
   listings — prices must show `1,234.00 د.إ` (not `OMR 1,234.000` / `ر.ع.`).
2. `npx tsc --noEmit` → 0 errors.
3. `npm run lint` → no new errors (the pre-existing `Reveal.tsx:28` setState warning is
   out of scope; noted separately).
4. `npm run test` (int) → all green (the `properties-rbac` test was already updated to
   drop the per-property `currency` assertion; no re-breakage).
5. `npm run build` → EXIT 0.
6. **Restart NOT required:** change currency in admin, refresh frontend, see it live
   (the `afterChange` hook already calls `invalidateCurrencyConfig()` on Site Settings
   save — verify the new symbol appears without `next dev` restart).

---

## 4. Out of scope (flagged, not fixing now)

- The `Reveal.tsx:28` lint error (`setState` in effect) is pre-existing and unrelated.
- A true multi-currency model (per-property currency) is explicitly out of scope per
  spec §17 / `docs/property-listing-module-fields(1).md:305` — single global currency.
- `property.types.ts` `currency` field on `PublicPropertyDTO` left in place to avoid a
  wider refactor; it no longer drives display.

---

## 5. Implementation order

1. `format.ts`: add `getCurrency()` + `CurrencyProvider`/context (Change C2).
2. Wrap `(frontend)` and `(dashboard)` root layouts' `<body>` with `<CurrencyProvider>`.
3. Add `await loadCurrencyConfig()` to the 10 server pages (Change A).
4. Drop `?? 'OMR'` literals in the 3 pages (Change B).
5. Wire `PropertyCard` / `PropertySearchResults` to the context-aware formatter.
6. Run verification §3.
