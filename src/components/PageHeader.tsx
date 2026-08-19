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
        <nav className="breadcrumb" aria-label="Breadcrumb">
          {breadcrumb.map((b, i) => (
            <React.Fragment key={i}>
              {b.href ? (
                <Link href={b.href}>{b.label}</Link>
              ) : (
                <span>{b.label}</span>
              )}
              {i < breadcrumb.length - 1 ? ' / ' : ''}
            </React.Fragment>
          ))}
        </nav>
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
