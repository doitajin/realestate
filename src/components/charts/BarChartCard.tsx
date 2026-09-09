'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard } from './ChartCard'

export type BarPoint = { label: string; value: number }

const PRIMARY = '#3b82f6'

/**
 * Bar chart for categorical comparisons / pipeline stages
 * (e.g. leads by stage, viewings scheduled vs completed).
 * Pure presentational: receives already-aggregated `data` from the server page.
 */
export function BarChartCard({
  title,
  subtitle,
  data,
  color = PRIMARY,
  height = 240,
  valueLabel = 'Value',
}: {
  title: string
  subtitle?: string
  data: BarPoint[]
  color?: string
  height?: number
  valueLabel?: string
}) {
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
            contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.1)', fontSize: 12 }}
            formatter={((v: number) => [v, valueLabel]) as any}
          />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
