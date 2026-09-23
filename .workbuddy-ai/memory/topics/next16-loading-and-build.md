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
- **`.next/static/chunks` accumulates stale chunks across builds** — "N chunks contain X" is not a freshness proof. Grep for the *absence* of a string you removed, not just its presence.
- **Never import `messages/{en,ar}.json` into client-reachable code.** next-intl delivers the catalogue as RSC *data*; a direct import puts the whole ~66 kB catalogue into a client chunk. `src/lib/validation.ts` imports the generated `src/i18n/validation.en.json` slice (~1.3 kB) instead.

## jsdom is unusable in this environment
`jsdom@28` requires `undici`, which is **not installed** — `Error: Cannot find module 'undici/lib/handler/wrap-handler.js'`. So `vitest.config.mts` (`environment: 'jsdom'`, i.e. `npm run test:int`) cannot boot. Pure specs therefore live in `vitest.unit.config.mts` (`environment: 'node'`) — keep new DOM-free specs there. Anything needing a real DOM must be verified in a browser instead.
