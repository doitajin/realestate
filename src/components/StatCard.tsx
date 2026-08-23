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
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </>
  )
  
  // Mapping existing custom accent keys to daisyUI-like behavior or keeping custom if needed.
  // Assuming 'stat' class for individual items.
  const cls = `stat${accent ? ' text-' + (accent === 'warn' ? 'warning' : accent === 'danger' ? 'error' : accent) : ''}`
  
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
  return <div className="stats stats-vertical lg:stats-horizontal shadow w-full">{children}</div>
}
