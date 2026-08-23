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
import { PropertyGallery } from '@/components/PropertyGallery'
import { ListingAssistant } from '@/components/ListingAssistant'
import { MapView } from '@/components/map/MapView'
import { getMapSettings } from '@/lib/map/settings'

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

  const mapSettings = await getMapSettings()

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
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/properties">Properties</Link>
        <span>/</span>
        <span style={{ color: 'var(--text)', fontWeight: 500 }}>{title}</span>
      </nav>

      <PropertyGallery media={media} title={title} />

      <div className="property-detail-grid">
        <div className="property-main">
          <div className="property-title-row">
            <div>
              <span className={`purpose-tag ${p.purpose}`} style={{ marginBottom: '0.75rem', display: 'inline-block' }}>
                {p.purpose === 'sale' ? 'For Sale' : 'For Rent'}
              </span>
              <h1>{title}</h1>
              <p className="property-location">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--primary)' }}>
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {locationName}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <FavoriteButton propertyId={String(property.id)} />
              <ShareButtons url={`/properties/${slug}`} title={title} />
            </div>
          </div>

          <p className="property-price">{priceLabel}</p>

          <section className="facts">
            <div className="fact-item">
              <span className="fact-label">Bedrooms</span>
              <span className="fact-value">{p.bedrooms ?? '—'}</span>
            </div>
            <div className="fact-item">
              <span className="fact-label">Bathrooms</span>
              <span className="fact-value">{p.bathrooms ?? '—'}</span>
            </div>
            <div className="fact-item">
              <span className="fact-label">Built-up Area</span>
              <span className="fact-value">{p.area ? `${p.area} sqm` : '—'}</span>
            </div>
            <div className="fact-item">
              <span className="fact-label">Property Type</span>
              <span className="fact-value">
                {p.propertyType?.name ? (p.propertyType.name as any)?.en ?? p.propertyType.name : '—'}
              </span>
            </div>
          </section>

          {shortDescription && <p className="property-short" style={{ fontSize: '1.1rem', color: 'var(--text)', lineHeight: 1.6 }}>{shortDescription}</p>}

          <section style={{ margin: '2.5rem 0' }}>
            <h2 style={{ marginBottom: '1rem' }}>Property Overview</h2>
            <div className="richtext" style={{ lineHeight: 1.7, fontSize: '1.02rem', color: 'var(--text)' }}>
              {description}
            </div>
          </section>

          {amenities.length > 0 && (
            <section style={{ margin: '2.5rem 0' }}>
              <h2 style={{ marginBottom: '1rem' }}>Key Amenities & Features</h2>
              <ul className="amenity-list">
                {amenities.map((a: any) => (
                  <li key={a?.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--primary)', fontWeight: 700 }}>✓</span>
                    <span>{a?.name ? (a.name as any)?.en ?? a.name : ''}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.latitude && p.longitude && (
            <section style={{ margin: '2.5rem 0' }}>
              <h2 style={{ marginBottom: '1rem' }}>Location & Surroundings</h2>
              <MapView
                lat={Number(p.latitude)}
                lng={Number(p.longitude)}
                zoom={typeof p.mapZoom === 'number' ? p.mapZoom : 15}
                provider={mapSettings.provider}
                googleMapsApiKey={mapSettings.googleMapsApiKey}
                maplibreStyleUrl={mapSettings.maplibreStyleUrl}
              />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
                style={{ marginTop: '0.75rem' }}
              >
                Open in Google Maps ↗
              </a>
            </section>
          )}

        </div>
        <aside className="property-sidebar">
          {p.assignedAgent && (
            <div className="agent-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <span className="hero-eyebrow" style={{ color: 'var(--primary)', margin: 0 }}>Verified Listing Agent</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'rgba(20, 99, 86, 0.12)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.1rem' }}>
                  {typeof p.assignedAgent.name === 'string' ? p.assignedAgent.name.slice(0, 2).toUpperCase() : 'AG'}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                    {typeof p.assignedAgent.name === 'string'
                      ? p.assignedAgent.name
                      : (p.assignedAgent.name as any)?.en ?? 'Real Estate Agent'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>Licensed Property Advisor</p>
                </div>
              </div>
              {p.assignedAgent.phone && (
                <a
                  href={`https://wa.me/${p.assignedAgent.phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  Chat on WhatsApp
                </a>
              )}
            </div>
          )}

          <div className="viewing-box">
            <h3>Schedule a Private Viewing</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.88rem', margin: '0.25rem 0 1rem' }}>Choose your preferred date and our advisor will accompany you.</p>
            <ViewingRequestForm propertyId={p.id} authenticated={Boolean(user)} />
          </div>

          <div className="enquiry-box">
            <h3>Direct Enquiry</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.88rem', margin: '0.25rem 0 1rem' }}>Request official property brochure or pricing details.</p>
            <EnquiryForm propertyId={p.id} authenticated={Boolean(user)} />
          </div>

          <div className="assistant-box">
            <ListingAssistant />
          </div>
        </aside>
      </div>
    </article>
  )
}
