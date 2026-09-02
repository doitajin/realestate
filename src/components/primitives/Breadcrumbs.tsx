'use client'

import Link from 'next/link'
import React from 'react'
import { useTranslations } from 'next-intl'

export type Crumb = { label: string; href?: string }

export function Breadcrumbs({
  items,
  className = '',
}: {
  items: Crumb[]
  className?: string
}) {
  const t = useTranslations('common')
  return (
    <nav
      className={`breadcrumbs text-xs text-base-content/70 ${className}`}
      aria-label={t('ariaBreadcrumb')}
    >
      <ul>
        {items.map((item, i) => (
          <li
            key={`${item.label}-${i}`}
            className={i === items.length - 1 ? 'font-semibold text-base-content' : ''}
          >
            {item.href ? (
              <Link href={item.href} className="hover:text-primary transition-colors">
                {item.label}
              </Link>
            ) : (
              item.label
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}