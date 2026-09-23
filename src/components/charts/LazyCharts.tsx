'use client'

import nextDynamic from 'next/dynamic'
import { ChartSkeleton } from '@/components/Skeleton'

/**
 * Lazy entry points for the dashboard charts.
 *
 * These live in a Client Component on purpose. `next/dynamic` with
 * `ssr: false` is a hard build error inside a Server Component (Next 15+:
 * "`ssr: false` is not allowed with `next/dynamic` in Server Components"), and
 * the admin dashboard page is a Server Component. Declaring the imports here
 * lets the page import components that are already lazy.
 *
 * `ssr: false` is required, not stylistic: recharts reads `window` while the
 * module is evaluated, so server-rendering it throws.
 *
 * Each chart gets `ChartSkeleton` as its `loading` fallback, so the
 * `h-[340px]` chart slot is reserved before the bundle lands.
 */

export const TrendChart = nextDynamic(
  () => import('./TrendChart').then((mod) => mod.TrendChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
)

export const BreakdownChart = nextDynamic(
  () => import('./BreakdownChart').then((mod) => mod.BreakdownChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
)

export const BarChartCard = nextDynamic(
  () => import('./BarChartCard').then((mod) => mod.BarChartCard),
  { ssr: false, loading: () => <ChartSkeleton /> },
)
