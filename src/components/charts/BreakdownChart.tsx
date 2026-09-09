'use client'

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartCard } from './ChartCard'

export type BreakdownPoint = { label: string; value: number }

const DEFAULT_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#a855f7',
  '#06b6d4',
  '#64748b',
]

/**
 * Donut chart for categorical breakdowns (e.g. property status, enquiry stage).
 * Pure presentational: receives already-aggregated `data` from the server page.
 */
export function BreakdownChart({
  title,
  subtitle,
  data,
  height = 240,
  colors = DEFAULT_COLORS,
}: {
  title: string
  subtitle?: string
  data: BreakdownPoint[]
  height?: number
  colors?: string[]
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  return (
    <ChartCard title={title} subtitle={subtitle}>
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
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.1)', fontSize: 12 }}
            formatter={((v: number, name: any) => [
              `${v} (${total ? Math.round((v / total) * 100) : 0}%)`,
              name as string,
            ]) as any}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
