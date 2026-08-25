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
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-base-300 bg-base-200/50 p-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden>
        {icon ?? (
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />
          </svg>
        )}
      </div>
      <h3 className="text-base font-bold text-base-content">{title}</h3>
      {description && <p className="mt-1 max-w-[36ch] text-sm text-base-content/70">{description}</p>}
      {action && (
        <Link href={action.href ?? '#'} className="btn btn-primary mt-4">
          {action.label}
        </Link>
      )}
      {children}
    </div>
  )
}
