'use client'

import type { ReactNode } from 'react'

/**
 * Card wrapper for dashboard charts. Mirrors the existing `dash-panel` /
 * `DashboardSection` styling so charts sit visually alongside StatCards.
 */
export function ChartCard({
  title,
  subtitle,
  children,
  className = '',
}: {
  title: string
  subtitle?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`dash-panel flex flex-col p-3 ${className}`}>
      <div className="dash-section-head mb-3">
        <div>
          <h3 className="dash-section-title">{title}</h3>
          {subtitle ? <p className="dash-list-meta mt-0.5">{subtitle}</p> : null}
        </div>
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}
