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
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="card-media-placeholder">No image</div>
          )
        })()}
        <span className="badge badge-top">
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
        <p className="card-location">{property.location?.name ?? 'Oman'}</p>
        <p className="card-price">{priceLabel}</p>
        <p className="card-specs">
          {property.bedrooms ? `${property.bedrooms} bd` : ''}
          {property.bathrooms ? ` · ${property.bathrooms} ba` : ''}
          {property.area ? ` · ${property.area} sqm` : ''}
        </p>
      </div>
    </article>
  )
}
