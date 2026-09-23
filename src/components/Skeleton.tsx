import React from 'react'

/**
 * Skeleton primitives for perceived-performance placeholders.
 *
 * ## Why `display: block` is set explicitly
 *
 * daisyUI 5's `.skeleton` utility only supplies the shimmer (background,
 * gradient, `@keyframes skeleton`) — it deliberately does **not** set
 * `display`. A bare `<span>` is inline, and `height` / `width` /
 * `aspect-ratio` are ignored on non-replaced inline elements, so every bar
 * silently collapsed to a zero-height line. `Skeleton` therefore defaults to
 * block layout; pass `style.display` to opt out.
 *
 * ## Conventions
 *
 * - **No text.** Every primitive is `aria-hidden` and renders shapes only, so
 *   a skeleton can never leak an English literal onto `/ar`. The accessible
 *   label belongs on the surrounding `loading.tsx` / region, which can resolve
 *   `common.loading` through next-intl.
 * - **Match the real card.** Each skeleton mirrors the real component's outer
 *   classes and aspect ratios. A skeleton that is a different size still
 *   shifts layout, which defeats the purpose.
 * - **Reduced motion** is handled by daisyUI (the shimmer animation is inside
 *   `@media (prefers-reduced-motion: no-preference)`).
 */

export function Skeleton({
  className,
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <span
      className={`skeleton${className ? ' ' + className : ''}`}
      style={{ display: 'block', ...style }}
      aria-hidden
    />
  )
}

/**
 * Accessible wrapper for a route-level `loading.tsx`.
 *
 * The shapes themselves are `aria-hidden`, so the label is what a screen
 * reader actually announces. Callers resolve it from the message catalogue
 * (`common.loading`) — never pass an English literal, or it reaches `/ar`.
 */
export function LoadingRegion({
  label,
  children,
  className,
}: {
  label?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className} role="status" aria-busy="true" aria-live="polite">
      {label ? <span className="sr-only">{label}</span> : null}
      {children}
    </div>
  )
}

/** `count` stacked text lines, the last one short — reads as a paragraph. */
export function SkeletonText({
  lines = 3,
  height = 12,
  gap = 8,
  lastWidth = '60%',
}: {
  lines?: number
  height?: number
  gap?: number
  lastWidth?: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          style={{ height, width: i === lines - 1 && lines > 1 ? lastWidth : '100%' }}
        />
      ))}
    </div>
  )
}

/**
 * The shared listing-grid wrapper. Used by the `loading.tsx` boundaries so a
 * route skeleton lines up with the real grid
 * (`grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3`).
 */
export function SkeletonGrid({
  count = 6,
  render,
  className = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
}: {
  count?: number
  render: (index: number) => React.ReactNode
  className?: string
}) {
  return (
    <div className={className} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <React.Fragment key={i}>{render(i)}</React.Fragment>
      ))}
    </div>
  )
}

/* ─────────────────────────────── listing cards ─────────────────────────── */

const CARD_SHELL =
  'card relative overflow-hidden bg-base-100 rounded-[var(--radius-card)] shadow-[var(--shadow-soft)] ring-1 ring-base-300/50'

/** Mirrors `PropertyCard` — `aspect-[16/10]` media, then title / location / price. */
export function PropertyCardSkeleton() {
  return (
    <div className={CARD_SHELL} aria-hidden>
      <Skeleton style={{ aspectRatio: '16 / 10', width: '100%', borderRadius: 0 }} />
      <div className="card-body" style={{ gap: '0.5rem' }}>
        <Skeleton style={{ height: 18, width: '70%' }} />
        <Skeleton style={{ height: 14, width: '50%' }} />
        <Skeleton style={{ height: 20, width: '40%', marginTop: 4 }} />
      </div>
    </div>
  )
}

/** Mirrors `ProjectCard` — same shell and media ratio as the property card. */
export function ProjectCardSkeleton() {
  return (
    <div className={CARD_SHELL} aria-hidden>
      <Skeleton style={{ aspectRatio: '16 / 10', width: '100%', borderRadius: 0 }} />
      <div className="card-body" style={{ gap: '0.5rem' }}>
        <Skeleton style={{ height: 18, width: '65%' }} />
        <Skeleton style={{ height: 14, width: '45%' }} />
        <Skeleton style={{ height: 6, width: '100%', marginTop: 6 }} />
      </div>
    </div>
  )
}

/** Mirrors `AgentCard` — centred `w-24` round avatar, name, role, action. */
export function AgentCardSkeleton() {
  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60" aria-hidden>
      <div className="card-body items-center text-center gap-4">
        <Skeleton className="rounded-full" style={{ height: 96, width: 96 }} />
        <Skeleton style={{ height: 18, width: '55%' }} />
        <Skeleton style={{ height: 13, width: '40%' }} />
        <Skeleton style={{ height: 36, width: '70%', marginTop: 8, borderRadius: 8 }} />
      </div>
    </div>
  )
}

/** Mirrors `LocationCard` — overlay art plus a title / count block. */
export function LocationCardSkeleton() {
  return (
    <div
      className="card relative overflow-hidden bg-base-100 shadow-sm ring-1 ring-base-300/60"
      aria-hidden
    >
      <div className="card-body relative gap-1.5">
        <Skeleton style={{ height: 20, width: '60%' }} />
        <Skeleton style={{ height: 13, width: '35%' }} />
      </div>
    </div>
  )
}

/** Mirrors `DeveloperCard` — 48px logo, name, project count. */
export function DeveloperCardSkeleton() {
  return (
    <div className="card developer-card" aria-hidden>
      <div className="card-body" style={{ padding: '1.5rem' }}>
        <Skeleton style={{ height: 48, width: 48, borderRadius: 10, marginBottom: '1rem' }} />
        <Skeleton style={{ height: 18, width: '60%' }} />
        <Skeleton style={{ height: 13, width: '40%', marginTop: '0.5rem' }} />
      </div>
    </div>
  )
}

/**
 * Mirrors `ReviewCard` — avatar + name/date row, rating on the right, then a
 * title and body. `ReviewSection` swaps this in while `/api/reviews` resolves.
 */
export function ReviewCardSkeleton() {
  return (
    <article className="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm" aria-hidden>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="rounded-full" style={{ height: 40, width: 40, flexShrink: 0 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Skeleton style={{ height: 14, width: 110 }} />
            <Skeleton style={{ height: 10, width: 70 }} />
          </div>
        </div>
        <Skeleton style={{ height: 16, width: 84, flexShrink: 0 }} />
      </div>

      <div className="mt-3">
        <Skeleton style={{ height: 15, width: '45%' }} />
      </div>
      <div className="mt-2">
        <SkeletonText lines={3} height={11} gap={7} lastWidth="70%" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 border-t border-base-200 pt-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} style={{ height: 11, width: '80%' }} />
        ))}
      </div>
    </article>
  )
}

/** Mirrors `StatCard` / `.dash-stat` — big value over an uppercase label. */
export function StatCardSkeleton() {
  return (
    <div className="dash-stat" aria-hidden>
      <Skeleton style={{ height: 28, width: 72 }} />
      <Skeleton style={{ height: 11, width: 96, marginTop: 4 }} />
    </div>
  )
}

/** A `StatGrid` of skeleton stat cards. */
export function StatGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="dash-stats" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  )
}

/* ─────────────────────────── dashboard / admin ─────────────────────────── */

/**
 * Placeholder for the lazily-imported dashboard charts. Height is pinned to the
 * real chart card (`h-[340px]`) so the grid does not reflow on hydration.
 *
 * Promoted here from `dashboard/admin/page.tsx`, which had it inline.
 */
export function ChartSkeleton({ height = 340 }: { height?: number }) {
  return (
    <div
      className="card bg-base-100 p-6 shadow-soft"
      style={{ height }}
      aria-hidden
    >
      <Skeleton style={{ height: 20, width: 176, marginBottom: 16 }} />
      <Skeleton style={{ height: 224, width: '100%' }} />
    </div>
  )
}

/** A `DataTable` body placeholder — `rows` × `cols` shimmering cells. */
export function TableSkeleton({
  rows = 8,
  cols = 4,
  className = 'card bg-base-100 p-6 shadow-soft',
}: {
  rows?: number
  cols?: number
  className?: string
}) {
  return (
    <div className={className} aria-hidden>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: 12,
        }}
      >
        {Array.from({ length: rows * cols }, (_, i) => (
          <Skeleton key={i} style={{ height: 14, width: i % cols === cols - 1 ? '60%' : '100%' }} />
        ))}
      </div>
    </div>
  )
}

/**
 * Detail-page placeholder: breadcrumbs → gallery → title/price → two-column
 * body. `PropertyDetail` and `ProjectDetail` share this outer container
 * (`mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 md:py-10 lg:px-8`), so one
 * shape serves the property, project, location and developer detail routes.
 */
export function DetailSkeleton() {
  return (
    <div
      className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 md:py-10 lg:px-8"
      aria-hidden
    >
      <Skeleton style={{ height: 14, width: 260 }} />

      <div className="flex flex-col gap-3">
        <Skeleton style={{ aspectRatio: '16 / 9', width: '100%', borderRadius: 16 }} />
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} style={{ aspectRatio: '4 / 3', width: '100%', borderRadius: 10 }} />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skeleton style={{ height: 34, width: '60%', maxWidth: 520 }} />
        <Skeleton style={{ height: 16, width: '35%', maxWidth: 300 }} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <SkeletonText lines={6} height={12} gap={9} />
          <Skeleton style={{ height: 220, width: '100%', borderRadius: 12 }} />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton style={{ height: 200, width: '100%', borderRadius: 16 }} />
          <Skeleton style={{ height: 120, width: '100%', borderRadius: 16 }} />
        </div>
      </div>
    </div>
  )
}

/** Title + description placeholder, matching `primitives/PageHeader`. */export function PageHeaderSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-hidden>
      <Skeleton style={{ height: 32, width: '45%', maxWidth: 420 }} />
      <Skeleton style={{ height: 14, width: '65%', maxWidth: 560 }} />
    </div>
  )
}

/* ────────────────────────────────── map ────────────────────────────────── */

/**
 * Map placeholder in a fixed-height box. Used by the `MapView` dynamic import,
 * so the 360px slot is reserved before Leaflet mounts. `label` is announced as
 * a `role="status"` (the inner `Skeleton` is `aria-hidden`), replacing the
 * spinner that had no accessible name.
 */
export function MapSkeleton({
  height = 360,
  label,
}: {
  height?: number
  label?: string
}) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-xl bg-base-200/50"
      style={{ height }}
      role="status"
      aria-live="polite"
    >
      {label ? <span className="sr-only">{label}</span> : null}
      <Skeleton style={{ height: '100%', width: '100%', borderRadius: 0 }} />
    </div>
  )
}
