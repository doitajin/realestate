import Link from 'next/link'
import React from 'react'

type Accent = 'primary' | 'warn' | 'danger' | 'info' | 'alert'

export function StatCard({
  label,
  value,
  href,
  accent,
}: {
  label: string
  value: number | string
  href?: string
  accent?: Accent
}) {
  const inner = (
    <>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </>
  )
  const cls = `stat-card${accent ? ' ' + accent : ''}`
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    )
  }
  return <div className={cls}>{inner}</div>
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="stat-grid">{children}</div>
}
