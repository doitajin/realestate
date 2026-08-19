import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import { EnquiryForm } from '@/components/EnquiryForm'
import { ViewingRequestForm } from '@/components/ViewingRequestForm'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ShareButtons } from '@/components/ShareButtons'

export const dynamic = 'force-dynamic'

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })

  const property = docs[0]
  if (!property) notFound()
  const p = property as any

  const title = typeof p.title === 'string' ? p.title : (p.title as any)?.en
  const description =
    typeof p.description === 'string'
      ? p.description
      : (p.description as any)?.en ?? ''
  const shortDescription =
    typeof p.shortDescription === 'string'
      ? p.shortDescription
      : (p.shortDescription as any)?.en ?? ''
  const locationName =
    p.location && typeof p.location.name === 'string'
      ? p.location.name
      : (p.location?.name as any)?.en ?? 'Oman'

  const priceLabel =
    p.purpose === 'rent'
      ? `${formatPrice(p.price, p.currency)} / ${
          p.pricePeriod === 'monthly'
            ? 'mo'
            : p.pricePeriod === 'yearly'
              ? 'yr'
              : p.pricePeriod ?? ''
        }`
      : formatPrice(p.price, p.currency)

  const amenities = Array.isArray(p.amenities) ? p.amenities : []
  const media = Array.isArray(p.media) ? p.media : []

  return (
    <article className="property-detail">
      <nav className="breadcrumb">
        <Link href="/">Home</Link> / <Link href="/properties">Properties</Link> / <span>{title}</span>
      </nav>

      <div className="gallery">
        {media.length === 0 && <div className="gallery-placeholder">No images</div>}
        {media.slice(0, 1).map((m: any, i: number) => (
          <img key={m?.id ?? i} src={m?.url} alt={m?.alt ?? title} className="gallery-main" />
        ))}
        <div className="gallery-thumbs">
          {media.slice(1, 5).map((m: any, i: number) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={m?.id ?? i} src={m?.url} alt={m?.alt ?? title} />
          ))}
        </div>
      </div>

      <div className="property-detail-grid">
        <div className="property-main">
          <div className="property-title-row">
            <div>
              <h1>{title}</h1>
              <p className="property-location">{locationName}</p>
            </div>
            <span className={`purpose-tag ${p.purpose}`}>
              {p.purpose === 'sale' ? 'For Sale' : 'For Rent'}
            </span>
          </div>

          <p className="property-price">{priceLabel}</p>

          <section className="facts">
            <div>
              <span className="fact-label">Bedrooms</span>
              <span className="fact-value">{p.bedrooms ?? '—'}</span>
            </div>
            <div>
              <span className="fact-label">Bathrooms</span>
              <span className="fact-value">{p.bathrooms ?? '—'}</span>
            </div>
            <div>
              <span className="fact-label">Area</span>
              <span className="fact-value">{p.area ? `${p.area} sqm` : '—'}</span>
            </div>
            <div>
              <span className="fact-label">Type</span>
              <span className="fact-value">
                {p.propertyType?.name ? (p.propertyType.name as any)?.en ?? p.propertyType.name : '—'}
              </span>
            </div>
          </section>

          {shortDescription && <p className="property-short">{shortDescription}</p>}

          <section>
            <h2>Description</h2>
            <div className="richtext">{description}</div>
          </section>

          {amenities.length > 0 && (
            <section>
              <h2>Amenities</h2>
              <ul className="amenity-list">
                {amenities.map((a: any) => (
                  <li key={a?.id}>{a?.name ? (a.name as any)?.en ?? a.name : ''}</li>
                ))}
              </ul>
            </section>
          )}

          {p.latitude && p.longitude && (
            <section>
              <h2>Location</h2>
              <div className="map-embed">
                <iframe
                  title="Property location"
                  width="100%"
                  height="320"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                    Number(p.longitude) - 0.01
                  }%2C${Number(p.latitude) - 0.01}%2C${Number(p.longitude) + 0.01}%2C${
                    Number(p.latitude) + 0.01
                  }&layer=mapnik&marker=${p.latitude}%2C${p.longitude}`}
                />
                <a
                  href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=15/${p.latitude}/${p.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm btn-outline mt-2"
                >
                  Open in maps
                </a>
              </div>
            </section>
          )}
        </div>

        <aside className="property-sidebar">
          {p.assignedAgent && (
            <div className="agent-card">
              <h3>Listed by</h3>
              <p className="agent-name">
                {typeof p.assignedAgent.name === 'string'
                  ? p.assignedAgent.name
                  : (p.assignedAgent.name as any)?.en ?? ''}
              </p>
              {p.assignedAgent.phone && <p>{p.assignedAgent.phone}</p>}
            </div>
          )}

          <div className="action-card">
            <h3>Actions</h3>
            <FavoriteButton propertyId={p.id} />
            <div className="mt-3">
              <ShareButtons
                url={`${process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'}/properties/${p.slug}`}
                title={title}
              />
            </div>
          </div>

          <div className="viewing-box">
            <h3>Schedule a viewing</h3>
            <ViewingRequestForm propertyId={p.id} authenticated={Boolean(user)} />
          </div>

          <div className="enquiry-box">
            <h3>Enquire about this property</h3>
            <EnquiryForm propertyId={p.id} authenticated={Boolean(user)} />
          </div>
        </aside>
      </div>
    </article>
  )
}
