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
import { MobileEnquiryBar } from '@/components/MobileEnquiryBar'
import type { ReactElement } from 'react'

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

  const beds = p.bedrooms ? `${p.bedrooms} Beds` : null
  const baths = p.bathrooms ? `${p.bathrooms} Baths` : null
  const area = p.area ? `${p.area} m²` : null
  const typeName =
    p.propertyType?.name ? (p.propertyType.name as any)?.en ?? p.propertyType.name : null

  return (
    <article className="property-detail">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/properties">Properties</Link>
        <span aria-hidden="true">/</span>
        <span className="breadcrumb-current">{title}</span>
      </nav>

      <PropertyGallery media={media} title={title} />

      <div className="property-detail-grid">
        <div className="property-main">
          <header className="property-header">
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
              {p.reference && <span className="property-ref">Ref: {p.reference}</span>}
              <span className="property-header-actions">
                <FavoriteButton propertyId={String(property.id)} />
              </span>
            </div>

            <h1 className="property-title">{title}</h1>
            <p className="property-location">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {locationName}
            </p>
          </header>

          {shortDescription && (
            <p className="property-lead-highlight">{shortDescription}</p>
          )}

          <section className="key-facts" aria-label="Key property specifications">
            {beds && <Fact icon="bed" label="Bedrooms" value={beds} />}
            {baths && <Fact icon="bath" label="Bathrooms" value={baths} />}
            {area && <Fact icon="area" label="Built-up Area" value={area} />}
            {typeName && <Fact icon="home" label="Property Type" value={typeName} />}
          </section>

          {description && (
            <section className="property-section">
              <h2 className="section-title">About This Residence</h2>
              <div className="property-prose">{description}</div>
            </section>
          )}

          {amenities.length > 0 && (
            <section className="property-section">
              <h2 className="section-title">Key Amenities &amp; Features</h2>
              <p className="section-subtitle">
                Premium lifestyle and functional specifications included with this property
              </p>
              <ul className="amenity-grid">
                {amenities.map((a: any) => (
                  <li key={a?.id} className="amenity-chip">
                    <span className="amenity-chip-icon" aria-hidden="true">✓</span>
                    <span>{a?.name ? (a.name as any)?.en ?? a.name : ''}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.latitude && p.longitude && (
            <section className="property-section">
              <div className="section-header-row">
                <div>
                  <h2 className="section-title">Location &amp; Surroundings</h2>
                  <p className="section-subtitle">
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

              <div className="property-map">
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

        <aside className="property-sidebar">
          <div className="enquiry-card" id="enquiry-panel">
            <div className="enquiry-price">
              <span className="enquiry-price-value">{priceLabel}</span>
              {pricePeriodLabel && <span className="enquiry-price-period">{pricePeriodLabel}</span>}
            </div>
            <div className="enquiry-mini-facts">
              {beds && <span>{beds}</span>}
              {baths && <span>{baths}</span>}
              {area && <span>{area}</span>}
            </div>
            <PropertyActionTabs propertyId={String(p.id)} authenticated={Boolean(user)} />
          </div>

          {p.assignedAgent && (
            <div className="agent-card">
              <span className="section-eyebrow">Listing Advisor</span>
              <div className="agent-card-head">
                <div className="agent-avatar">
                  {typeof p.assignedAgent.name === 'string' ? p.assignedAgent.name.slice(0, 2).toUpperCase() : 'AG'}
                </div>
                <div>
                  <h3 className="agent-name">
                    {typeof p.assignedAgent.name === 'string'
                      ? p.assignedAgent.name
                      : (p.assignedAgent.name as any)?.en ?? 'Real Estate Agent'}
                  </h3>
                  <p className="agent-role">Verified Licensed Partner</p>
                </div>
              </div>

              {p.assignedAgent.phone && (
                <a
                  href={`https://wa.me/${p.assignedAgent.phone.replace(/[^0-9]/g, '')}?text=Hi,%20I%20am%20interested%20in%20${encodeURIComponent(title)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-block"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  Contact on WhatsApp
                </a>
              )}
            </div>
          )}

          <div className="assistant-box">
            <ListingAssistant />
          </div>

          <div className="sidebar-share">
            <span className="sidebar-share-label">Share this listing</span>
            <ShareButtons url={`/properties/${slug}`} title={title} />
          </div>
        </aside>
      </div>

      <section className="property-share-bottom">
        <span className="property-share-label">Share this property</span>
        <ShareButtons url={`/properties/${slug}`} title={title} />
      </section>

      <MobileEnquiryBar priceLabel={priceLabel} pricePeriodLabel={pricePeriodLabel} />
    </article>
  )
}

function Fact({ icon, label, value }: { icon: string; label: string; value: string }) {
  const paths: Record<string, ReactElement> = {
    bed: (
      <>
        <path d="M2 4v16" />
        <path d="M2 8h18a2 2 0 0 1 2 2v10" />
        <path d="M2 17h20" />
        <path d="M6 8v9" />
      </>
    ),
    bath: (
      <>
        <path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1 1.5V14" />
        <path d="M2 14h20v2a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-2Z" />
        <path d="M6 14V5" />
      </>
    ),
    area: (
      <>
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M3 9h18" />
        <path d="M9 21V9" />
      </>
    ),
    home: (
      <>
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </>
    ),
  }
  return (
    <div className="fact-item">
      <span className="fact-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {paths[icon]}
        </svg>
      </span>
      <span className="fact-label">{label}</span>
      <span className="fact-value">{value}</span>
    </div>
  )
}
