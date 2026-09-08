import Link from 'next/link'
import React from 'react'

export type StatAccent = 'primary' | 'info' | 'warn' | 'danger' | 'alert'

export function StatCard({
  label,
  value,
  href,
  accent,
}: {
  label: string
  value: number | string
  href?: string
  accent?: StatAccent
}) {
  const inner = (
    <>
      <span className="dash-stat-value">{value}</span>
      <span className="dash-stat-label">{label}</span>
    </>
  )
  const attrs = accent ? { 'data-accent': accent } : {}

  if (href) {
    return (
      <Link href={href} className="dash-stat" {...attrs}>
        {inner}
      </Link>
    )
  }
  return (
    <div className="dash-stat" {...attrs}>
      {inner}
    </div>
  )
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="dash-stats">{children}</div>
}
