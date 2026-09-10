'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { SeriesPoint } from '@/lib/admin/insights'

/**
 * Chart kit for the Payload CMS admin panel.
 *
 * The dashboard charts in `@/components/charts` rely on daisyUI + the
 * dashboard stylesheet, neither of which is loaded inside `/admin`. These
 * components are styled with Payload's own theme variables instead, so they
 * follow the CMS light/dark theme automatically.
 *
 * Palette is intentionally monochrome (mid-tone slate ramp) so slices stay
 * readable on both light and dark admin themes.
 */

const NEUTRALS = [
  '#64748b',
  '#94a3b8',
  '#cbd5e1',
  '#475569',
  '#b6c2d1',
  '#334155',
  '#dbe2ea',
  '#7c8899',
]

const SERIES_COLORS = {
  properties: '#94a3b8',
  enquiries: '#64748b',
  viewings: '#cbd5e1',
  users: '#475569',
}

const axisTick = { fill: 'var(--theme-elevation-600)', fontSize: 11 } as const

const tooltipStyle: CSSProperties = {
  background: 'var(--theme-elevation-0)',
  border: '1px solid var(--theme-border-color)',
  borderRadius: 4,
  color: 'var(--theme-text)',
  fontSize: 12,
  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
}

const tooltipLabelStyle: CSSProperties = { color: 'var(--theme-text)', fontSize: 12 }

export function Panel({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div
      style={{
        background: 'var(--theme-elevation-0)',
        border: '1px solid var(--theme-border-color)',
        borderRadius: 4,
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
      }}
    >
      <div style={{ marginBottom: '0.75rem' }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--theme-text)' }}>
          {title}
        </h3>
        {subtitle ? (
          <p
            style={{
              margin: '0.125rem 0 0',
              fontSize: 12,
              color: 'var(--theme-elevation-600)',
            }}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  )
}

export function EmptyChart({ message }: { message: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: 200,
        fontSize: 12,
        color: 'var(--theme-elevation-600)',
      }}
    >
      {message}
    </div>
  )
}

export function StatTile({ label, value }: { label: string; value: number | string }) {
  return (
    <div
      style={{
        background: 'var(--theme-elevation-0)',
        border: '1px solid var(--theme-border-color)',
        borderRadius: 4,
        padding: '0.875rem 1rem',
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--theme-elevation-600)' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--theme-text)', lineHeight: 1.2 }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
    </div>
  )
}

export function DonutChart({
  title,
  subtitle,
  data,
  emptyMessage,
  height = 240,
}: {
  title: string
  subtitle?: string
  data: SeriesPoint[]
  emptyMessage: string
  height?: number
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  return (
    <Panel title={title} subtitle={subtitle}>
      {data.length === 0 ? (
        <EmptyChart message={emptyMessage} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="55%"
              outerRadius="82%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={NEUTRALS[i % NEUTRALS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={tooltipLabelStyle}
              itemStyle={tooltipLabelStyle}
              formatter={((value: number, name: string) => [
                `${value} (${total ? Math.round((value / total) * 100) : 0}%)`,
                name,
              ]) as never}
            />
            <Legend wrapperStyle={{ fontSize: 11, color: 'var(--theme-elevation-600)' }} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </Panel>
  )
}

export function BarChartCard({
  title,
  subtitle,
  data,
  emptyMessage,
  valueLabel,
  height = 240,
  horizontal = false,
}: {
  title: string
  subtitle?: string
  data: SeriesPoint[]
  emptyMessage: string
  valueLabel: string
  height?: number
  /** Horizontal bars read better for long labels (locations, agent names). */
  horizontal?: boolean
}) {
  return (
    <Panel title={title} subtitle={subtitle}>
      {data.length === 0 ? (
        <EmptyChart message={emptyMessage} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          {horizontal ? (
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-elevation-200)" />
              <XAxis type="number" tick={axisTick} allowDecimals={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                tick={axisTick}
                tickLine={false}
                width={110}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                itemStyle={tooltipLabelStyle}
                formatter={((value: number) => [value, valueLabel]) as never}
              />
              <Bar dataKey="value" fill={NEUTRALS[0]} radius={[0, 4, 4, 0]} maxBarSize={28} />
            </BarChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-elevation-200)" />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} />
              <YAxis tick={axisTick} allowDecimals={false} tickLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                itemStyle={tooltipLabelStyle}
                formatter={((value: number) => [value, valueLabel]) as never}
              />
              <Bar dataKey="value" fill={NEUTRALS[0]} radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          )}
        </ResponsiveContainer>
      )}
    </Panel>
  )
}

export type TrendSeriesKey = keyof typeof SERIES_COLORS

export function TrendChart({
  title,
  subtitle,
  data,
  series,
  emptyMessage,
  height = 260,
}: {
  title: string
  subtitle?: string
  data: Record<string, string | number>[]
  series: { key: TrendSeriesKey; label: string }[]
  emptyMessage: string
  height?: number
}) {
  const gradId = useId().replace(/:/g, '')
  const hasData = data.some((row) =>
    series.some((s) => Number(row[s.key] ?? 0) > 0),
  )

  if (!hasData) {
    return (
      <Panel title={title} subtitle={subtitle}>
        <EmptyChart message={emptyMessage} />
      </Panel>
    )
  }

  return (
    <Panel title={title} subtitle={subtitle}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient
                key={s.key}
                id={`${gradId}-${s.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={SERIES_COLORS[s.key]} stopOpacity={0.3} />
                <stop offset="95%" stopColor={SERIES_COLORS[s.key]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-elevation-200)" />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} />
          <YAxis tick={axisTick} allowDecimals={false} tickLine={false} />
          <Tooltip
            contentStyle={tooltipStyle}
            labelStyle={tooltipLabelStyle}
            itemStyle={tooltipLabelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: 'var(--theme-elevation-600)' }} />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={SERIES_COLORS[s.key]}
              strokeWidth={2}
              fill={`url(#${gradId}-${s.key})`}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </Panel>
  )
}
