'use client'

import Link from 'next/link'
import React from 'react'
import { useTranslations } from 'next-intl'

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
  const t = useTranslations('common')
  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60 border border-dashed border-base-300">
      <div className="card-body items-center text-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary" aria-hidden>
          {icon ?? (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />
            </svg>
          )}
        </div>
        <h3 className="card-title justify-center text-base">{title || t('noResults')}</h3>
        {description && <p className="max-w-[36ch] text-sm text-base-content/70">{description}</p>}
        {action && (
          <Link href={action.href ?? '#'} className="btn btn-primary mt-1">
            {action.label}
          </Link>
        )}
        {children}
      </div>
    </div>
  )
}