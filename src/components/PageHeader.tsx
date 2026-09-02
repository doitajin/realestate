'use client'

import Link from 'next/link'
import React from 'react'
import { useTranslations } from 'next-intl'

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
  const t = useTranslations('common')
  return (
    <header className="mb-5">
      {breadcrumb && breadcrumb.length > 0 && (
        <div className="breadcrumbs text-sm" aria-label={t('ariaBreadcrumb')}>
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-base-content md:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-base-content/70">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}