import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ShareButtons } from '@/components/ShareButtons'
import { PropertyGallery } from '@/components/PropertyGallery'
import { PropertyActionTabs } from '@/components/PropertyActionTabs'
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
      ? `${formatPrice(p.price, p.currency)}`
      : formatPrice(p.price, p.currency)

  const pricePeriodLabel =
    p.purpose === 'rent'
      ? p.pricePeriod === 'monthly'
        ? '/ month'
        : p.pricePeriod === 'yearly'
          ? '/ year'
          : p.pricePeriod ? `/ ${p.pricePeriod}` : ''
      : null

  const amenities = Array.isArray(p.amenities) ? p.amenities : []
  const media = Array.isArray(p.media) ? p.media : []

  return (
    <article className="property-detail" style={{ paddingTop: '0.75rem', paddingBottom: '3.5rem' }}>
      {/* Breadcrumb navigation */}
      <nav className="breadcrumb" style={{ marginBottom: '1.25rem' }}>
        <Link href="/">Home</Link>
        <span style={{ opacity: 0.5 }}>/</span>
        <Link href="/properties">Properties</Link>
        <span style={{ opacity: 0.5 }}>/</span>
        <span style={{ color: '#0f172a', fontWeight: 600 }}>{title}</span>
      </nav>

      {/* Media Showcase */}
      <PropertyGallery media={media} title={title} />

      {/* Main Content Grid */}
      <div className="property-detail-grid">
        <div className="property-main" style={{ minWidth: 0 }}>
          {/* Header Row */}
          <div className="property-tag-group">
            <span className={`purpose-tag ${p.purpose}`}>
              {p.purpose === 'sale' ? 'For Sale' : 'For Rent'}
            </span>
            <span className="property-verified-tag">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Verified Listing
            </span>
            {p.reference && (
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'var(--font-mono, monospace)' }}>
                Ref: {p.reference}
              </span>
            )}
          </div>

          <div className="property-title-row">
            <div>
              <h1>{title}</h1>
              <p className="property-location">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: 'var(--primary)', flexShrink: 0 }}>
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {locationName}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0 }}>
              <FavoriteButton propertyId={String(property.id)} />
              <ShareButtons url={`/properties/${slug}`} title={title} />
            </div>
          </div>

          {/* Price Bar */}
          <div className="property-price-wrap">
            <span className="property-price">{priceLabel}</span>
            {pricePeriodLabel && <span className="property-price-sub">{pricePeriodLabel}</span>}
          </div>

          {/* Architectural Key Facts */}
          <section className="facts" aria-label="Key property specifications">
            <div className="fact-item">
              <div className="fact-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 4v16" />
                  <path d="M2 8h18a2 2 0 0 1 2 2v10" />
                  <path d="M2 17h20" />
                  <path d="M6 8v9" />
                </svg>
              </div>
              <span className="fact-label">Bedrooms</span>
              <span className="fact-value">{p.bedrooms ? `${p.bedrooms} Beds` : '—'}</span>
            </div>

            <div className="fact-item">
              <div className="fact-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1 1.5V14" />
                  <path d="M2 14h20v2a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-2Z" />
                  <path d="M6 14V5" />
                </svg>
              </div>
              <span className="fact-label">Bathrooms</span>
              <span className="fact-value">{p.bathrooms ? `${p.bathrooms} Baths` : '—'}</span>
            </div>

            <div className="fact-item">
              <div className="fact-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="3" rx="2" />
                  <path d="M3 9h18" />
                  <path d="M9 21V9" />
                </svg>
              </div>
              <span className="fact-label">Built-up Area</span>
              <span className="fact-value">{p.area ? `${p.area} sqm` : '—'}</span>
            </div>

            <div className="fact-item">
              <div className="fact-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <span className="fact-label">Property Type</span>
              <span className="fact-value">
                {p.propertyType?.name ? (p.propertyType.name as any)?.en ?? p.propertyType.name : 'Residential'}
              </span>
            </div>
          </section>

          {/* Editorial Lead Quote / Short Description */}
          {shortDescription && (
            <div className="property-lead-highlight">
              {shortDescription}
            </div>
          )}

          {/* Overview Story */}
          <section style={{ margin: '2.5rem 0' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.85rem', color: '#0f172a' }}>
              About This Residence
            </h2>
            <div style={{ lineHeight: 1.75, fontSize: '1.02rem', color: '#334155', maxWidth: '68ch', whiteSpace: 'pre-line' }}>
              {description}
            </div>
          </section>

          {/* Key Amenities Matrix */}
          {amenities.length > 0 && (
            <section style={{ margin: '2.5rem 0', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem', color: '#0f172a' }}>
                Key Amenities &amp; Features
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.9rem', margin: '0 0 1rem' }}>
                Premium lifestyle and functional specifications included with this property
              </p>
              <ul className="amenity-grid">
                {amenities.map((a: any) => (
                  <li key={a?.id} className="amenity-chip">
                    <div className="amenity-chip-icon">✓</div>
                    <span>{a?.name ? (a.name as any)?.en ?? a.name : ''}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Interactive Map Section */}
          {p.latitude && p.longitude && (
            <section style={{ margin: '2.5rem 0', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                    Location &amp; Surroundings
                  </h2>
                  <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0.2rem 0 0' }}>
                    Explore the surrounding neighborhood and proximity in {locationName}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  Open in Google Maps ↗
                </a>
              </div>

              <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-soft)' }}>
                <MapView
                  lat={Number(p.latitude)}
                  lng={Number(p.longitude)}
                  zoom={typeof p.mapZoom === 'number' ? p.mapZoom : 15}
                  provider={mapSettings.provider}
                  googleMapsApiKey={mapSettings.googleMapsApiKey}
                  maplibreStyleUrl={mapSettings.maplibreStyleUrl}
                />
              </div>
            </section>
          )}
        </div>

        {/* Sticky Conversion Sidebar */}
        <aside className="property-sidebar">
          {/* Verified Listing Agent Card */}
          {p.assignedAgent && (
            <div className="agent-card">
              <span className="section-eyebrow" style={{ marginBottom: '0.65rem' }}>
                Listing Advisor
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, var(--primary), var(--primary-600))', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.05rem', boxShadow: '0 2px 6px rgba(20, 99, 86, 0.25)', flexShrink: 0 }}>
                  {typeof p.assignedAgent.name === 'string' ? p.assignedAgent.name.slice(0, 2).toUpperCase() : 'AG'}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                    {typeof p.assignedAgent.name === 'string'
                      ? p.assignedAgent.name
                      : (p.assignedAgent.name as any)?.en ?? 'Real Estate Agent'}
                  </h3>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Verified Licensed Partner
                  </p>
                </div>
              </div>

              {p.assignedAgent.phone && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <a
                    href={`https://wa.me/${p.assignedAgent.phone.replace(/[^0-9]/g, '')}?text=Hi,%20I%20am%20interested%20in%20${encodeURIComponent(title)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                    style={{ width: '100%', gap: '0.5rem' }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    Contact on WhatsApp
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Interactive Action Tabs (Viewing vs Enquiry) */}
          <PropertyActionTabs propertyId={String(p.id)} authenticated={Boolean(user)} />

          {/* AI Listing Assistant Widget */}
          <div className="assistant-box">
            <ListingAssistant />
          </div>
        </aside>
      </div>
    </article>
  )
}

