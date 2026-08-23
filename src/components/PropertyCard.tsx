import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/format'
import { FavoriteButton } from '@/components/FavoriteButton'
import { mediaUrl } from '@/lib/mediaUrl'
import type { PublicPropertyDTO } from '@/services/property.types'

export const PropertyCard = ({ property }: { property: PublicPropertyDTO }) => {
  const priceLabel =
    property.purpose === 'rent'
      ? `${formatPrice(property.price, property.currency)} / ${
          property.pricePeriod === 'monthly'
            ? 'mo'
            : property.pricePeriod === 'yearly'
              ? 'yr'
              : property.pricePeriod ?? ''
        }`
      : formatPrice(property.price, property.currency)

  return (
    <article className="card">
      <Link href={`/properties/${property.slug}`} className="card-media">
        {(() => {
          const src = mediaUrl(property.primaryImage, 'card')
          return src ? (
            <Image
              src={src}
              alt={property.primaryImage?.alt || property.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="card-media-placeholder">No image</div>
          )
        })()}
        <span className={`badge badge-top ${property.purpose}`}>
          {property.purpose === 'sale' ? 'For Sale' : 'For Rent'}
        </span>
        {property.featured && <span className="badge badge-featured">Featured</span>}
      </Link>
      <div className="card-body">
        <div className="card-title-row">
          <h3 className="card-title">
            <Link href={`/properties/${property.slug}`}>{property.title}</Link>
          </h3>
          <FavoriteButton propertyId={property.id} className="favorite-btn-compact" />
        </div>
        <p className="card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {property.location?.name ?? 'Oman'}
        </p>
        <p className="card-price">{priceLabel}</p>
        <div className="card-specs">
          {property.bedrooms ? (
            <span className="card-specs-pill">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9" /></svg>
              {property.bedrooms} bd
            </span>
          ) : null}
          {property.bathrooms ? (
            <span className="card-specs-pill">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-1C4.7 2.5 4 3.2 4 4v3h16V4c0-.8-.7-1.5-1.5-1.5a1.5 1.5 0 0 0-1 1L15 6M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M2 12h20" /></svg>
              {property.bathrooms} ba
            </span>
          ) : null}
          {property.area ? (
            <span className="card-specs-pill">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" /></svg>
              {property.area} sqm
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}
