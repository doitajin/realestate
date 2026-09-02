'use client'

import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { pickLocalized } from '@/i18n/localized'
import { getLocalizedPath } from '@/i18n/path'

export const LocationCard = ({ location }: { location: any }) => {
  const t = useTranslations('locations')
  const locale = useLocale()
  const name = pickLocalized(location.name as any, locale)
  const desc = pickLocalized(location.description as any, locale)
  const count = typeof location.propertyCount === 'number' ? location.propertyCount : 0
  const image = location.image?.url

  return (
    <Link
      href={getLocalizedPath(locale, `/properties/search?location=${location.id}`)}
      className="card group relative overflow-hidden bg-base-100 shadow-sm ring-1 ring-base-300/60 hover:shadow-md hover:ring-primary/40 transition-all duration-300 no-underline"
    >
      {image ? (
        <div className="absolute inset-0 z-0 opacity-15 group-hover:opacity-25 transition-opacity bg-cover bg-center" style={{ backgroundImage: `url(${image})` }} />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-primary/5 via-transparent to-base-200/50 pointer-events-none" />
      )}

      <div className="card-body relative z-10 gap-1.5">
        <div className="flex items-start justify-between mb-8">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-inner group-hover:scale-105 transition-transform">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <span className="badge badge-soft badge-primary">
            {count} {t('properties')}
          </span>
        </div>

        <h3 className="card-title text-xl">
          {name}
        </h3>
        {desc ? (
          <p className="text-sm text-base-content/70 line-clamp-2 leading-relaxed">
            {desc}
          </p>
        ) : (
          <p className="text-sm text-base-content/60 leading-relaxed">
            {t('exploreProperties', { name })}
          </p>
        )}
        <div className="flex items-center gap-1 text-xs font-bold text-primary mt-3 group-hover:translate-x-1 transition-transform">
          <span>{t('exploreListings')}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </Link>
  )
}