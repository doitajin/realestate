import Link from 'next/link'
import React from 'react'

export function EmptyState({
  title,
  description,
  icon,
  action,
  children,
}: {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: { href?: string; label: string }
  children?: React.ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden>
        {icon ?? (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />
          </svg>
        )}
      </div>
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && (
        <Link href={action.href ?? '#'} className="btn-primary">
          {action.label}
        </Link>
      )}
      {children}
    </div>
  )
}
