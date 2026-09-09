'use client'

import { useId } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard } from './ChartCard'

export type TrendPoint = { label: string; value: number }

const PRIMARY = '#3b82f6'

/**
 * Area chart for time-series data (e.g. signups / leads per month).
 * Pure presentational: receives already-aggregated `data` from the server page.
 */
export function TrendChart({
  title,
  subtitle,
  data,
  color = PRIMARY,
  height = 240,
  valueLabel = 'Value',
}: {
  title: string
  subtitle?: string
  data: TrendPoint[]
  color?: string
  height?: number
  valueLabel?: string
}) {
  const gradId = useId().replace(/:/g, '')
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.35} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="text-base-300" opacity={0.4} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            className="text-base-content/60"
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            className="text-base-content/60"
            allowDecimals={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid rgba(0,0,0,0.1)',
              fontSize: 12,
            }}
            formatter={((v: number) => [v, valueLabel]) as any}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
