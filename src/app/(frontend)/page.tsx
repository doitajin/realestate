import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { EmptyState } from '@/components/EmptyState'
import { SearchBar } from '@/components/SearchBar'
import { Reveal } from '@/components/Reveal'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

function SectionHeader({ title, link }: { title: string; link?: { href: string; label: string } }) {
  return (
    <div className="section-head">
      <div data-impeccable-variants="b4f7cba4" data-impeccable-variant-count="1" style={{ display: "contents" }}>
        {/* impeccable-variants-start b4f7cba4 */}
        {/* Original */}
        <div data-impeccable-variant="original">
          <h2>{title}</h2>
        </div>
        {/* Variants: insert below this line */}
        {/* impeccable-variants-end b4f7cba4 */}
      </div>
      {link && <Link href={link.href}>{link.label}</Link>}
    </div>
  )
}

export default async function HomePage() {
  const payload = await getPayload({ config: await config })

  const [featuredRes, latestRes, locationsRes, countRes] = await Promise.all([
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
    payload.find({ collection: 'properties', where: { status: { equals: 'published' } }, limit: 1, depth: 0 }).then((r: any) => r.totalDocs).catch(() => 0),
  ])

  const featured = featuredRes.docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = latestRes.docs.filter((p) => !featuredIds.has(p.id))
  const searchLocations = locationsRes.docs.map((loc: any) => ({
    id: loc.id,
    name: loc.name?.en ?? loc.name,
  }))
  const areas = locationsRes.docs.filter((loc: any) => loc.type === 'area')
  const totalListings: number = countRes

  return (
    <div className="home">
      {/* ── Hero (asymmetric, image-led) ── */}
      <section className="hero bg-base-100 min-h-[40vh] py-16">
        <div className="hero-content text-center">
          <div className="max-w-2xl flex flex-col items-center gap-4">
            <div className="badge badge-soft">
              <span className="w-2 h-2 rounded-full bg-primary mr-2" /> Live · Verified Homes Added Daily
            </div>
            <span className="text-xs uppercase tracking-widest text-primary font-bold">Luxury & Verified Properties in Oman</span>
            <h1 className="text-5xl font-bold">Find Your Perfect Place in Oman</h1>
            <p className="text-lg text-base-content/80">Buy, rent, and invest in verified villas, apartments, and master-planned communities across Muscat and the Sultanate.</p>
            <div className="w-full">
              <SearchBar locations={searchLocations} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Browse by location ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Explore Prime Locations"
            link={{ href: '/locations', label: 'View all locations →' }}
          />
        </Reveal>
        <div className="chips">
          {areas.map((loc: any) => (
            <Link
              key={loc.id}
              className="chip"
              href={`/properties/search?location=${loc.id}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'inline', marginRight: '4px', verticalAlign: '-1px' }}>
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {loc.name?.en ?? loc.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured properties ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Featured Residences"
            link={{ href: '/properties', label: 'Explore all properties →' }}
          />
        </Reveal>
        {featured.length === 0 ? (
          <EmptyState
            title="No featured properties"
            description="No featured properties available at the moment."
            icon={
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m3 9 18 0" />
                <path d="m9 21 0-12" />
              </svg>
            }
          />
        ) : (
          <div className="carousel">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 60}>
                <PropertyCard property={p} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Editorial split: why us + lifestyle image ── */}
      <section className="section">
        <div className="editorial-split">
          <Reveal>
            <span className="hero-eyebrow" style={{ color: 'var(--primary)', fontWeight: 800 }}>
              The RealEstate.om Standard
            </span>
            <h2>A Calmer, Verified Way to Find a Home in Oman</h2>
            <p className="section-lead">
              Every listing is independently checked, every agent is licensed, and every neighbourhood is mapped.
              Search without noise, tour with confidence, and secure your new home with complete peace of mind.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem' }}>
              {[
                ['100% Verified Listings', 'Each property is vetted for title authenticity and pricing accuracy before going live.'],
                ['Licensed Local Advisors', 'Connect directly with certified property specialists with in-depth neighbourhood expertise.'],
                ['Real-Time Instant Alerts', 'Receive curated notifications the moment a property matching your criteria enters the market.'],
              ].map(([t, d]) => (
                <li key={t} style={{ display: 'flex', gap: '0.65rem', marginBottom: '0.85rem', alignItems: 'flex-start' }}>
                  <span aria-hidden style={{ color: '#ffffff', background: 'var(--primary)', padding: '0.15rem 0.4rem', borderRadius: '50%', fontWeight: 800, fontSize: '0.75rem', lineHeight: 1, marginTop: '2px' }}>✓</span>
                  <span>
                    <strong style={{ display: 'block', color: '#0f172a', fontSize: '0.92rem', fontWeight: 700 }}>{t}</strong>
                    <span style={{ color: '#334155', fontSize: '0.85rem', lineHeight: 1.45 }}>
                      {d}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem', margin: '0 0 1.15rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-display)', lineHeight: 1 }}>
                {totalListings.toLocaleString()}+
              </span>
              <span style={{ fontWeight: 600, color: '#334155', fontSize: '0.88rem' }}>verified properties active across Oman</span>
            </div>
            <Link href="/properties" className="btn btn-primary">
              Explore Available Properties →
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
            title="Latest Arrivals"
            link={{ href: '/properties', label: 'View full collection →' }}
          />
        </Reveal>
        {latest.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="No listings added yet."
            icon={
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m3 9 18 0" />
                <path d="m9 21 0-12" />
              </svg>
            }
          />
        ) : (
          <div className="carousel">
            {latest.map((p, i) => (
              <Reveal key={p.id} delay={i * 60}>
                <PropertyCard property={p} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Neighbourhoods band (image-led) ── */}
      <section className="section">
        <Reveal>
          <div className="neighbourhood-band">
            <h2>Explore Muscat, Neighbourhood by Neighbourhood</h2>
            <p>
              From the vibrant marina at Al Mouj to the serene hills of Qurum and coastal luxury at Jebel Sifah, find the area that fits your lifestyle.
            </p>
            <Link href="/locations" className="btn btn-primary" style={{ background: '#ffffff', color: 'var(--primary)' }}>
              Browse Neighbourhood Guides →
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
