'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { useFormatPrice } from '@/components/CurrencyProvider'
import { FavoriteButton } from '@/components/FavoriteButton'
import { mediaUrl } from '@/lib/mediaUrl'
import type { PublicPropertyDTO } from '@/services/property.types'
import { getLocalizedPath } from '@/i18n/path'

export const PropertyCard = ({
  property,
  brand,
}: {
  property: PublicPropertyDTO
  brand?: { companyName?: string; logoUrl?: string | null }
}) => {
  const t = useTranslations('properties')
  const tCommon = useTranslations('common')
  const locale = useLocale()

  const formattedPrice = useFormatPrice(property.price, property.currency)
  const priceLabel =
    property.purpose === 'rent'
      ? `${formattedPrice} / ${property.pricePeriod === 'monthly'
        ? t('perMonth')
        : property.pricePeriod === 'yearly'
          ? t('perYear')
          : property.pricePeriod ?? ''
      }`
      : formattedPrice

  const src = mediaUrl(property.primaryImage, 'card')

  const distanceLabel = (() => {
    if (typeof property.distance !== 'number') return null
    return property.distance >= 1000
      ? `${(property.distance / 1000).toFixed(1)} km`
      : `${Math.round(property.distance)} m`
  })()

  return (
    <article className="card group relative bg-base-100 shadow-sm ring-1 ring-base-300/60 transition-all duration-300 hover:shadow-md hover:ring-primary/40 overflow-hidden">
      <figure className="relative aspect-[16/10] w-full overflow-hidden bg-base-200 m-0">
        <Link href={getLocalizedPath(locale, `/properties/${property.slug}`)} className="block relative h-full w-full">
          {src ? (
            <Image
              src={src}
              alt={property.primaryImage?.alt || property.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-base-200 text-base-content/50 p-6 text-center">
              {brand?.logoUrl ? (
                <Image
                  src={brand.logoUrl}
                  alt={brand.companyName || 'Real Estate'}
                  width={120}
                  height={32}
                  className="h-8 w-auto max-w-[70%] object-contain opacity-70"
                />
              ) : (
                <>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-60">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span className="font-display font-semibold text-base-content/50">{brand?.companyName || 'Real Estate'}</span>
                </>
              )}
            </div>
          )}
        </Link>

        <div className="absolute top-3 left-3 flex gap-2 z-10">
          <span className={`badge ${property.purpose === 'sale' ? 'badge-primary badge-sm ' : 'badge-neutral badge-sm'}`}>
            {property.purpose === 'sale' ? t('forSale') : t('forRent')}
          </span>
          {property.featured && (
            <span className="badge text-warning badge-sm">{t('featured')}</span>
          )}
        </div>

        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton propertyId={property.id} />
        </div>
      </figure>

      <div className="card-body gap-3 p-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-base-content/60 font-medium">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-primary">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{property.location?.name ?? 'Oman'}</span>
            {distanceLabel && (
              <span className="text-primary font-semibold">· {t('distanceAway', { distance: distanceLabel })}</span>
            )}
          </div>
          <h3 className="card-title text-lg">
            <Link href={getLocalizedPath(locale, `/properties/${property.slug}`)} className="no-underline hover:text-primary transition-colors">
              {property.title}
            </Link>
          </h3>
        </div>

        <div className="text-lg font-extrabold text-primary font-display">
          {priceLabel}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-base-200 text-xs text-base-content/70 font-medium">
          {property.bedrooms ? (
            <span className="badge badge-soft gap-1 badge-sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9" /></svg>
              {t('beds', { count: property.bedrooms })}
            </span>
          ) : null}
          {property.bathrooms ? (
            <span className="badge badge-soft gap-1 badge-sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v3h16V4c0-.8-.7-1.5-1.5-1.5a1.5 1.5 0 0 0-1 1L15 6M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M2 12h20" /></svg>
              {t('baths', { count: property.bathrooms })}
            </span>
          ) : null}
          {property.area ? (
            <span className="badge badge-soft gap-1 badge-sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" /></svg>
              {property.area} {tCommon('m2', { defaultValue: 'm²' })}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}