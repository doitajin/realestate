import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { SearchBar } from '@/components/SearchBar'
import { Reveal } from '@/components/Reveal'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

function SectionHeader({ title, link }: { title: string; link?: { href: string; label: string } }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {link && <Link href={link.href}>{link.label}</Link>}
    </div>
  )
}

export default async function HomePage() {
  const payload = await getPayload({ config: await config })

  const [featuredRes, latestRes, locationsRes] = await Promise.all([
    searchProperties(payload, { sort: 'newest', limit: 12 }, 'en').catch(() => emptyResult),
    searchProperties(payload, { sort: 'newest', limit: 6 }, 'en').catch(() => emptyResult),
    payload
      .find({
        collection: 'locations',
        where: { isActive: { equals: true }, type: { in: ['area', 'city', 'neighborhood'] } },
        limit: 12,
        depth: 0,
      })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const featured = featuredRes.docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = latestRes.docs.filter((p) => !featuredIds.has(p.id))
  const searchLocations = locationsRes.docs.map((loc: any) => ({
    id: loc.id,
    name: loc.name?.en ?? loc.name,
  }))
  const areas = locationsRes.docs.filter((loc: any) => loc.type === 'area')

  return (
    <div className="home">
      {/* ── Hero (asymmetric, image-led) ── */}
      <section className="hero">
        <span className="hero-eyebrow">Oman property, verified</span>
        <h1>Find your place in Oman</h1>
        <p>Buy, rent, and discover verified homes, villas, and communities across Muscat and beyond.</p>
        <SearchBar locations={searchLocations} />
      </section>

      {/* ── Browse by location ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Browse by location"
            link={{ href: '/locations', label: 'All locations' }}
          />
        </Reveal>
        <div className="chips">
          {areas.map((loc: any) => (
            <Link
              key={loc.id}
              className="chip"
              href={`/properties/search?location=${loc.id}`}
            >
              {loc.name?.en ?? loc.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured properties ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Featured properties"
            link={{ href: '/properties', label: 'View all' }}
          />
        </Reveal>
        <div className="property-grid">
          {featured.map((p, i) => (
            <Reveal key={p.id} delay={i * 60}>
              <PropertyCard property={p} />
            </Reveal>
          ))}
          {featured.length === 0 && <p className="muted">No featured properties yet.</p>}
        </div>
      </section>

      {/* ── Editorial split: why us + lifestyle image ── */}
      <section className="section">
        <div className="editorial-split">
          <Reveal>
            <span className="hero-eyebrow" style={{ color: 'var(--primary)' }}>
              Why RealEstate.om
            </span>
            <h2>A calmer way to find a home in Oman</h2>
            <p className="section-lead">
              Every listing is verified, every agent is vetted, and every neighbourhood is mapped.
              Search without noise, tour with confidence, and move in sooner.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '1.5rem 0 0', display: 'grid', gap: '0.85rem' }}>
              {[
                ['Verified listings', 'Each property is checked before it goes live.'],
                ['Local agents', 'Talk directly to agents who know the area.'],
                ['Saved searches', 'Get alerted the moment a match appears.'],
              ].map(([t, d]) => (
                <li key={t} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <span
                    aria-hidden
                    style={{
                      flex: '0 0 auto',
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: 'rgba(12,97,90,0.12)',
                      color: 'var(--primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                    }}
                  >
                    ✓
                  </span>
                  <span>
                    <strong style={{ display: 'block' }}>{t}</strong>
                    <span className="muted" style={{ fontSize: '0.92rem' }}>
                      {d}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/properties" className="btn btn-primary" style={{ marginTop: '1.75rem' }}>
              Explore properties
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <img
              src="/images/interior-living.png"
              alt="Bright minimalist living room in a modern Oman apartment with sea views"
              className="editorial-image"
            />
          </Reveal>
        </div>
      </section>

      {/* ── Latest listings ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Latest listings"
            link={{ href: '/properties', label: 'View all' }}
          />
        </Reveal>
        <div className="property-grid">
          {latest.map((p, i) => (
            <Reveal key={p.id} delay={i * 60}>
              <PropertyCard property={p} />
            </Reveal>
          ))}
          {latest.length === 0 && <p className="muted">No listings yet.</p>}
        </div>
      </section>

      {/* ── Neighbourhoods band (image-led) ── */}
      <section className="section">
        <Reveal>
          <div className="neighbourhood-band">
            <h2 style={{ color: '#fff', maxWidth: '18ch' }}>Explore Muscat, neighbourhood by neighbourhood</h2>
            <p style={{ color: 'rgba(255,255,255,0.9)', maxWidth: '46ch', margin: '0 0 1.5rem' }}>
              From the marina at Al Mouj to the hills of Qurum, find the area that fits how you live.
            </p>
            <Link href="/locations" className="btn btn-primary" style={{ background: '#fff', color: 'var(--primary-700)' }}>
              Browse locations
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
