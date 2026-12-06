'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react'
import { formatArea, formatOMR, mediaUrl, pick } from '@/lib/format'
import type { Property } from '@/lib/types'
import { usePortal } from './PortalProvider'

export function PropertyCard({
  property,
  highlighted = false,
  onHover,
}: {
  property: Property
  highlighted?: boolean
  onHover?: (id: number | null) => void
}) {
  const { locale, favoriteIds, toggleFavorite, t } = usePortal()
  const isSaved = favoriteIds.includes(property.id)
  const primaryImage = property.images[0] || 'ChatGPT Image Sep 13, 2026, 02_21_04 PM.webp'
  const purposeLabel = property.purpose === 'rent' ? t.property.rent : t.property.sale
  const typeLabel = t.enums[property.propertyType] || property.propertyType

  return (
    <article
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-[var(--op-surface)] transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        highlighted
          ? 'border-[var(--op-primary)] ring-2 ring-[var(--op-primary)]/20'
          : 'border-[var(--op-border)]'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
        <Link href={`/properties/${property.slug}`} className="block h-full w-full">
          <Image
            src={mediaUrl(primaryImage)}
            alt={pick(property.title, locale)}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            referrerPolicy="no-referrer"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        <button
          type="button"
          onClick={() => toggleFavorite(property.id)}
          aria-label={isSaved ? t.property.savedFavorite : t.property.saveFavorite}
          className="absolute top-3 end-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm backdrop-blur transition hover:scale-105"
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[var(--op-muted)]">
          <span className="truncate">
            {purposeLabel} · {typeLabel}
            {property.featured ? ` · ${t.property.featured}` : ''}
          </span>
          <span className="font-mono tabular-nums shrink-0">{property.reference}</span>
        </div>

        <Link
          href={`/properties/${property.slug}`}
          className="line-clamp-2 text-base font-bold text-[var(--op-text)] transition group-hover:text-[var(--op-primary)]"
        >
          {pick(property.title, locale)}
        </Link>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--op-muted)]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--op-primary)]" />
          <span className="truncate">{pick(property.locationName, locale)}</span>
        </div>

        <div className="tabular-nums mt-4 text-lg font-extrabold text-[var(--op-primary)]">
          {formatOMR(property.price, locale, property.pricePeriod)}
        </div>

        <div className="tabular-nums mt-auto flex items-center gap-4 border-t border-[var(--op-border)] pt-3.5 text-xs font-medium text-[var(--op-muted)]">
          {property.bedrooms !== null && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <BedDouble className="h-4 w-4 text-[var(--op-primary)]" />
              {property.bedrooms} {t.property.beds}
            </span>
          )}
          {property.bathrooms !== null && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Bath className="h-4 w-4 text-[var(--op-primary)]" />
              {property.bathrooms} {t.property.baths}
            </span>
          )}
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Maximize2 className="h-3.5 w-3.5 text-[var(--op-primary)]" />
            {formatArea(property.areaSqm, locale)}
          </span>
        </div>
      </div>
    </article>
  )
}
