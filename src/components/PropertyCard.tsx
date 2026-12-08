'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { useFormatPrice } from '@/components/CurrencyProvider'
import { FavoriteButton } from '@/components/FavoriteButton'
import { mediaUrl } from '@/lib/mediaUrl'
import type { PublicPropertyDTO } from '@/services/property.types'
import { getLocalizedPath } from '@/i18n/path'
import { RiMapPin2Line, RiAedLine, RiShowersLine, RiDashboardLine } from 'react-icons/ri'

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
          : (property.pricePeriod ?? '')
      }`
      : formattedPrice

  const src = mediaUrl(property.primaryImage, 'card')

  const distanceLabel = (() => {
    if (typeof property.distance !== 'number') return null
    return property.distance >= 1000
      ? `${(property.distance / 1000).toFixed(1)} km`
      : `${Math.round(property.distance)} m`
  })()

  const href = getLocalizedPath(locale, `/properties/${property.slug}`)
  const hasSpecs = property.bedrooms || property.bathrooms || property.area

  return (
    <article className="card group relative bg-base-100 overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-soft)] ring-1 ring-base-300/50 transition-all duration-[400ms] ease-[var(--ease-haptic)] hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5 hover:ring-primary/30">

      {/* ── 1. Image + overlaid price ─────────────────────────────────────── */}
      <figure className="relative aspect-[16/10] w-full overflow-hidden bg-base-200 m-0">
        <Link href={href} className="absolute inset-0 z-0" tabIndex={-1} aria-hidden="true" />

        {src ? (
          <Image
            src={src}
            alt={property.primaryImage?.alt || property.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-[600ms] ease-[var(--ease-haptic)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-base-200 text-base-content/40 p-6 text-center">
            {brand?.logoUrl ? (
              <Image
                src={brand.logoUrl}
                alt={brand.companyName || 'Real Estate'}
                width={120} height={32}
                className="h-8 w-auto max-w-[70%] object-contain opacity-60"
              />
            ) : (
              <>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-50" aria-hidden="true">
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span className="font-display text-sm font-medium text-base-content/40">{brand?.companyName || 'Real Estate'}</span>
              </>
            )}
          </div>
        )}

        {/* bottom gradient scrim — price sits here */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-neutral/80 to-transparent z-10" />

        {/* ── 1a. Top-left: purpose + featured ──────────────────────────── */}
        <div className="absolute top-3 left-3 flex gap-1.5 z-20">
          <span className={`badge badge-sm font-medium ${property.purpose === 'sale' ? 'badge-primary' : 'badge-neutral'}`}>
            {property.purpose === 'sale' ? t('forSale') : t('forRent')}
          </span>
          {property.featured && (
            <span className="badge badge-sm badge-warning">{t('featured')}</span>
          )}
        </div>

        {/* ── 1b. Top-right: favourite ───────────────────────────────────── */}
        <div className="absolute top-3 right-3 z-20">
          <FavoriteButton propertyId={property.id} />
        </div>

        {/* ── 1c. Bottom: price (over scrim) ────────────────────────────── */}
        <div className="absolute bottom-0 inset-x-0 px-4 pb-3.5 pt-6 z-20 flex items-end justify-between gap-2">
          <p className="font-display text-xl font-bold text-white leading-none tracking-tight">
            {priceLabel}
          </p>
          {distanceLabel && (
            <span className="text-[11px] font-medium text-white/70 shrink-0 pb-0.5">
              {t('distanceAway', { distance: distanceLabel })}
            </span>
          )}
        </div>
      </figure>

      {/* ── 2. Card body ──────────────────────────────────────────────────── */}
      <div className="p-4 pb-4 flex flex-col gap-2.5">

        {/* ── 2a. Location ──────────────────────────────────────────────── */}
        <div className="flex items-center gap-1 text-xs text-base-content/50 font-medium -mb-0.5">
          <RiMapPin2Line className="shrink-0 text-primary" size={13} />
          <span className="truncate">{property.location?.name ?? 'Oman'}</span>
        </div>

        {/* ── 2b. Title ─────────────────────────────────────────────────── */}
        <h3 className="font-display text-base font-semibold text-base-content leading-snug line-clamp-2">
          <Link href={href} className="no-underline hover:text-primary transition-colors duration-200">
            {property.title}
          </Link>
        </h3>

        {/* ── 2c. Specs row ─────────────────────────────────────────────── */}
        {hasSpecs && (
          <div className="flex items-center gap-0 pt-2.5 border-t border-base-200 divide-x divide-base-200">
            {property.bedrooms && (
              <span className="flex items-center gap-1 text-xs text-base-content/60 font-medium pr-3">
                <RiAedLine className="shrink-0 text-primary" size={13} />
                {t('beds', { count: property.bedrooms })}
              </span>
            )}
            {property.bathrooms && (
              <span className="flex items-center gap-1 text-xs text-base-content/60 font-medium px-3">
                <RiShowersLine className="shrink-0 text-primary" size={13} />
                {t('baths', { count: property.bathrooms })}
              </span>
            )}
            {property.area && (
              <span className="flex items-center gap-1 text-xs text-base-content/60 font-medium pl-3">
                <RiDashboardLine className="shrink-0 text-primary" size={13} />
                {property.area}&thinsp;{tCommon('m2', { defaultValue: 'm²' })}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  )
}