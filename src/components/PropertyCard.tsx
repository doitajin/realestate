import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/format'
import { FavoriteButton } from '@/components/FavoriteButton'
import { mediaUrl } from '@/lib/mediaUrl'
import type { PublicPropertyDTO } from '@/services/property.types'

export const PropertyCard = ({
  property,
  brand,
}: {
  property: PublicPropertyDTO
  brand?: { companyName?: string; logoUrl?: string | null }
}) => {
  const priceLabel =
    property.purpose === 'rent'
      ? `${formatPrice(property.price, property.currency)} / ${property.pricePeriod === 'monthly'
        ? 'mo'
        : property.pricePeriod === 'yearly'
          ? 'yr'
          : property.pricePeriod ?? ''
      }`
      : formatPrice(property.price, property.currency)

  const src = mediaUrl(property.primaryImage, 'card')

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white border border-base-200 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-base-200">
        <Link href={`/properties/${property.slug}`} className="block relative w-full h-full">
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
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-60">
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              {brand?.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.companyName || 'Real Estate'}
                  className="h-8 w-auto max-w-[70%] object-contain opacity-70"
                />
              ) : (
                <span className="font-display font-semibold text-base-content/50">{brand?.companyName || 'Real Estate'}</span>
              )}
            </div>
          )}
        </Link>

        <div className="absolute top-3 left-3 flex gap-2 z-10">
          <span className={`text-xs font-bold px-3 py-1 rounded-full shadow-sm text-white ${property.purpose === 'sale' ? 'bg-[#0f5132]' : 'bg-slate-700'}`}>
            {property.purpose === 'sale' ? 'For Sale' : 'For Rent'}
          </span>
          {property.featured && (
            <span className="text-xs font-bold px-3 py-1 rounded-full shadow-sm text-white bg-amber-600">
              Featured
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton propertyId={property.id} className="favorite-btn-compact bg-white/80 backdrop-blur-md rounded-full p-2 shadow-sm hover:bg-white transition-colors" />
        </div>
      </div>

      <div className="p-5 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs text-base-content/60 font-medium">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-primary">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{property.location?.name ?? 'Oman'}</span>
          </div>
          <h3 className="text-lg font-bold text-base-content line-clamp-1 group-hover:text-primary transition-colors">
            <Link href={`/properties/${property.slug}`} className="no-underline text-inherit">
              {property.title}
            </Link>
          </h3>
        </div>

        <div className="text-lg font-extrabold text-primary font-display">
          {priceLabel}
        </div>

        <div className="flex items-center gap-4 pt-3 border-t border-base-100 text-xs text-base-content/70 font-medium">
          {property.bedrooms ? (
            <span className="flex items-center gap-1 bg-base-200/50 px-2.5 py-1 rounded-lg">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9" /></svg>
              {property.bedrooms} Beds
            </span>
          ) : null}
          {property.bathrooms ? (
            <span className="flex items-center gap-1 bg-base-200/50 px-2.5 py-1 rounded-lg">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v3h16V4c0-.8-.7-1.5-1.5-1.5a1.5 1.5 0 0 0-1 1L15 6M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M2 12h20" /></svg>
              {property.bathrooms} Baths
            </span>
          ) : null}
          {property.area ? (
            <span className="flex items-center gap-1 bg-base-200/50 px-2.5 py-1 rounded-lg">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" /></svg>
              {property.area} m²
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}
