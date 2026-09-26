# Next 16 — loading boundaries, skeletons, build traps

## Loading / error boundaries
- `loading.tsx` must **not** be added blanket at `(frontend)/[locale]/` — it also covers `(auth)/login` etc. Add per route. Label it via `getLoadingLabel()` (`src/i18n/loading.ts`), never a literal.
- **`loading.tsx` and `error.tsx` take NO `params`/`searchParams` in Next 16.** A signature like `({ params }: { params: Promise<{locale}> })` compiles, the build passes, and the boundary 500s at runtime with `TypeError: Cannot destructure property 'locale' of '(intermediate value)' as it is undefined.` — Next renders `Loading()` with no props. No static gate catches this; only a real server/browser request does. Read the locale via `getLocale()` from `next-intl/server` (request-scoped config, works inside the Suspense fallback) — see `src/i18n/loading.ts`. Same trap for any `loading.tsx`/`error.tsx` reading route params.
- **`loading.tsx` bodies may be inlined** into shared `[root-of-the-server]`/`src_*.js` chunks rather than split into a standalone `_loading_tsx_` chunk (esp. root-level/shared boundaries like `(dashboard)/[locale]/dashboard` and `(frontend)/[locale]`). A missing `_loading_tsx_` chunk is **NOT** "not built" — confirm via unique-content grep (`TableSkeleton` is used only by the dashboard boundary; the generic frontend boundary uses `px-4 py-8 md:py-12`).
- **`next/dynamic` + `ssr: false` is a hard build error in a Server Component** (Next 16). Put the lazy imports in a `'use client'` module — see `src/components/charts/LazyCharts.tsx`.

## Skeletons
- **daisyUI 5 `.skeleton` sets no `display`** — a bare `<span>` collapses and `height`/`width`/`aspect-ratio` are ignored. `src/components/Skeleton.tsx` forces `display: block`; keep it that way.
- **A skeleton must match the real card's outer classes and aspect ratio** — a differently-sized placeholder still shifts layout, which is the whole point.
- **Payload admin (`/admin`) has no daisyUI.** Use `ShimmerEffect` / `StaggeredShimmers` from `@payloadcms/ui` + `var(--theme-*)`; `.skeleton` and `bg-base-100` do not exist there.

## Build / artifact inspection
- **Safe-delete hook blocks `rm -rf .next`** (bulk >50 files → "Permission denied" / SIGTERM non-interactively). A clean rebuild via `rm` needs the user's interactive confirmation; otherwise build WITHOUT `rm`, or use a temporary `distDir`. A frozen `.next` can mask newly-added route files in artifact greps.
- **Never `TaskStop` a `next build` during "Finalizing page optimization"** — it truncates `.next/dev/types/validator.ts` (tsconfig `include`s `.next/dev/types/**/*.ts`), breaking `tsc`/`next build` type-check until that single file is deleted (`rm -f .next/dev/types/validator.ts`).
- **A killed build leaves a stale `.next/lock` that can hang an entire `npm run test:unit` run — but the hang is *not* deterministic.** Observed 2026-09-26: after the lock appeared, one full run hung 16 min (killed) while the next completed normally in 54 s, with `.next` untouched by either. Individual files under `timeout 60` also reported 124 for `cachedQueries`/`dbPool`/`localized`, yet each passed in ~10 ms inside a full run. **Do not spend time hunting a per-file hang on this evidence** — if a suite run stalls, first `rm -f .next/lock` and re-run; only if it stalls *again* is it real. The smoke test is `npm run test:unit` (~54 s, 19 files); treat anything past ~3 min as the lock, not as a failing test.
- **Killing `npm run test:unit` mid-build can take `next build` with it** (npm lifecycle + shared process group), leaving `.next/server` **empty** with a 0-byte `.next/lock` behind. Recovery: `rm -f .next/lock && npm run build` (~5 min cold). Symptom of the damaged state: the CSS gate tests in `serviceWorkerOfflineFallback.test.ts` **skip** rather than fail, because their `*_client-reference-manifest.js` inputs are gone.
- **`.next/static/chunks` accumulates stale chunks across builds** — "N chunks contain X" is not a freshness proof. Grep for the *absence* of a string you removed, not just its presence.
- **Never import `messages/{en,ar}.json` into client-reachable code.** next-intl delivers the catalogue as RSC *data*; a direct import puts the whole ~66 kB catalogue into a client chunk. `src/lib/validation.ts` imports the generated `src/i18n/validation.en.json` slice (~1.3 kB) instead.

## jsdom is unusable in this environment
`jsdom@28` requires `undici`, which is **not installed** — `Error: Cannot find module 'undici/lib/handler/wrap-handler.js'`. So `vitest.config.mts` (`environment: 'jsdom'`, i.e. `npm run test:int`) cannot boot. Pure specs therefore live in `vitest.unit.config.mts` (`environment: 'node'`) — keep new DOM-free specs there. Anything needing a real DOM must be verified in a browser instead.

## Service worker (`public/sw.js`) — see `docs/reference/09` §18
- **`respondWith`'s promise IS the page's `fetch()` promise.** A branch that rejects surfaces as
  `Uncaught (in promise) … at sw.js:<line>` in *application* code, and it hides the honest
  `TypeError: Failed to fetch`. Never reject from inside `respondWith`.
- **A passthrough branch must not call `respondWith` at all** — `return` before entering it.
- **`respondWith(undefined)` is worse than a rejection**: the page's fetch never settles and the
  browser aborts the handler with "did not respond with a Response within the timeout period".
  Guard `x || y` chains where `y` can be `undefined` (a cache-miss `catch` handler).
- Use `Response.error()` for "could not answer" — a *failed fetch*, exactly like no SW installed.
- Only `res.ok` is cacheable; a 5xx/opaque response must not become a hashed asset's permanent answer.
- `caches.open`/`match` can throw (private mode, eviction) — wrap, degrade to network.
- Test route: `sw.js` is plain script source (top-level `self.addEventListener`), so it cannot be
  imported. `tests/unit/helpers/swHarness.cjs` runs the **real file** in a `worker_threads` worker
  with a ServiceWorkerGlobalScope shim. `.cjs` is deliberate — a data-URL worker is loaded as ESM
  and cannot `require('node:worker_threads')`.

## CSS route groups and the `<link rel=preload as=style>` warning — see `docs/reference/09` §19
- **`as` is never the bug.** The tag is already `<link rel="preload" as="style">`; Chrome prints that
  clause for *any unconsumed* preload. Do **not** add `onload="this.rel='stylesheet'"` — that is for
  preloads the app injects itself, and **this app emits no preload at all**
  (`grep -rn 'rel="preload"' src/` → nothing).
- **It is NOT in the server HTML.** Verified 2026-09-27 by fetching both pages and reading `<head>`:
  `/en/login` → stylesheet `16_vu-ydc_9p5.css`, no CSS preload; `/en/dashboard` → stylesheets
  `16_vu-…` + `23g5mb_mlmrkn.css`, still no CSS preload. **Do not diagnose this from `curl`ing the
  page — the preload will not be there.**
- **It is created client-side by React on a `next/link` navigation.** In `react-dom-client`, the
  `"style"` resource case calls `preloadStylesheet()` (creating `link[rel=preload][as=style]`) *and*
  appends `<link rel=stylesheet data-precedence=next>`. The browser keys a preload by `as`, so those
  are **two different resources** — the preload is never consumed and Chrome's timer fires. Next's
  `client/app-link-gc.js` manages these same tags, evidence the duplication is known upstream.
- **Reproduced live** (Playwright → `/en/login` → `/en/dashboard/admin`, build `HmuaClzSJGOxN…`):
  each of `16_vu-…css` and `23g5mb_mlmrkn.css` is requested **twice** (once as preload, once as the
  stylesheet); the final DOM contains **stylesheets only**. Console messages during the navigation:
  **zero** preload warnings — Chrome's warning is a DevTools *network* entry, not a `console.warn`.
  **A Playwright `page.on('console')` check cannot see it.**
- **Severity: cosmetic.** The second request hits the HTTP cache / coalesces, so bytes are fetched
  once. No layout shift, no rendering defect. `dashboard.css` loads only where used.
- **Left unfixed deliberately.** The only real fix is to stop importing CSS from a route-group
  layout (fold `dashboard.css` into `globals.css`), which changes **cascade order app-wide** —
  Tailwind's `@layer` position depends on where the `@import` lands in the concatenated bundle, so
  `.dash-shell`/`.field-error` move relative to utilities. Real regression risk on every page, taken
  to silence a DevTools timer.
- **The gate is `CSS route-group isolation` in `tests/unit/serviceWorkerOfflineFallback.test.ts`.**
  It reads `entryCSSFiles` (keyed by project path) from
  `.next/server/app/<route>/page_client-reference-manifest.js`. Rules asserted: no dashboard-only
  chunk reaches the storefront; the dashboard layout still gets its private CSS; exactly **one**
  chunk (`globals.css`) is shared between `(frontend)` and `(dashboard)`. Break-tested by adding
  `import '../../(dashboard)/[locale]/dashboard.css'` to the storefront layout → 3 tests fail with
  `unexpectedly shared CSS chunk(s): 16_vu-ydc_9p5.css, 23g5mb_mlmrkn.css`.
  **The gate guards the split, not the duplicate fetch** — the duplication is a React-client
  property, unobservable from the build graph.
- **How to read `entryCSSFiles` from the CLI** (the manifest is a JS assignment, not JSON):
  strip everything up to `= {` and parse to the last `}`. It is keyed by project path *per route*, so
  one route's manifest already contains every ancestor layout's CSS — one storefront route + one
  dashboard route is a sufficient sample.
- **Chunk hashes change every build.** `16_vu-ydc_9p5.css` = globals, `23g5mb_mlmrkn.css` =
  dashboard **for build `HmuaClzSJGOxNHZ4xdqEi` only**. Never hardcode these in a test; compare
  *sets*, as the gate does.
- **`.next/app-build-manifest.json` does NOT exist in this Next 16 + Turbopack setup**, and
  `.next/build-manifest.json` has a single `/_app` key with no CSS. `entryCSSFiles` in the
  per-route client-reference manifest is the only reliable map.

## Verifying anything against the running demo
- The local server is `next start` on **:4000** with `NODE_ENV=production` in `.env`, so its config is
  baked at build time — **a schema or config change needs `npm run build` before the server sees it.**
- **Confirm the server matches the build before trusting a probe:** compare `.next/BUILD_ID` mtime
  with the process start, and `curl -o /dev/null -w '%{http_code}'` one chunk hash from the build. A
  server left running across a rebuild serves stale HTML against fresh chunk filenames.
- **Demo login** (`docs/platform-overview.html`, in the deliberate delete-before-publishing block):
  `ajin@bitzburg.com` / `Ajin@Bitzburg2026!` — a **Super Admin**, so it reaches `/dashboard/admin`.
  `POST /api/users/login` sets `payload-token`; use a cookie jar with `curl` or a Playwright login to
  read authenticated HTML.
- **Chrome's preload warning is not observable from Playwright's console API** — it is a DevTools
  network-panel entry. Reproduce the *request pattern* instead (count `page.on('request')` for the
  chunk) and reason from that.
