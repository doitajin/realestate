import Link from 'next/link'
import React from 'react'

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
}: {
  title: string
  description?: string
  breadcrumb?: { href?: string; label: string }[]
  actions?: React.ReactNode
}) {
  return (
    <header className="page-header">
      {breadcrumb && breadcrumb.length > 0 && (
        <div className="breadcrumbs text-sm" aria-label="Breadcrumb">
          <ul>
            {breadcrumb.map((b, i) => (
              <li key={i}>
                {b.href ? (
                  <Link href={b.href}>{b.label}</Link>
                ) : (
                  <span>{b.label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="page-header-row">
        <div>
          <h1>{title}</h1>
          {description && <p className="muted">{description}</p>}
        </div>
        {actions && <div className="page-header-actions">{actions}</div>}
      </div>
    </header>
  )
}
