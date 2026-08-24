import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { LocationCard } from '@/components/LocationCard'
import { EmptyState } from '@/components/EmptyState'
import { SearchBar } from '@/components/SearchBar'
import { getSiteSettings, getSiteBrand } from '@/lib/siteSettings'
import { Reveal } from '@/components/Reveal'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

function SectionHeader({ title, link, eyebrow }: { title: string; link?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <div className="section-head">
      <div data-impeccable-variants="b4f7cba4" data-impeccable-variant-count="1" style={{ display: "contents" }}>
        {/* impeccable-variants-start b4f7cba4 */}
        {/* Original */}
        <div data-impeccable-variant="original">
          {eyebrow ? <span className="section-eyebrow">{eyebrow}</span> : null}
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

  const [featuredRes, latestRes, locationsRes, countRes, filterData] = await Promise.all([
    searchProperties(payload, { sort: 'newest', limit: 12 }, 'en').catch(() => emptyResult),
    searchProperties(payload, { sort: 'newest', limit: 6 }, 'en').catch(() => emptyResult),
    payload
      .find({
        collection: 'locations',
        where: { isActive: { equals: true }, type: { in: ['area', 'city', 'neighborhood', 'governorate'] } },
        limit: 8,
        depth: 1,
        sort: 'sortOrder',
      })
      .catch(() => ({ docs: [] as any[] })),
    payload.find({ collection: 'properties', where: { status: { equals: 'published' } }, limit: 1, depth: 0 }).then((r: any) => r.totalDocs).catch(() => 0),
    getSearchFilterData(payload, 'en'),
  ])

  const featured = featuredRes.docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = latestRes.docs.filter((p) => !featuredIds.has(p.id))
  const searchLocations = filterData.locations.map((loc: any) => ({
    id: loc.id,
    name: loc.name?.en ?? loc.name,
  }))
  const areas = locationsRes.docs.filter((loc: any) => ['area', 'city', 'neighborhood', 'governorate'].includes(loc.type))
  const totalListings: number = countRes

  // Currency code from site settings, so the search bar shows the configured
  // currency (e.g. AED/USD) instead of a hardcoded OMR.
  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'
  const brand = await getSiteBrand()

  return (
    <div className="home">
      {/* ── Hero (asymmetric, image-led) ── */}
      <section className="hero bg-base-100">
        <div className="hero-content text-left p-0 max-w-4xl">
          <div className="flex flex-col items-start gap-3">
            <div className="hero-badge">
              <span className="dot" /> Verified Omani Luxury & Residential Portfolios
            </div>
            <span className="hero-eyebrow">Excellence in Real Estate</span>
            <h1>Find Your Sanctuary in the Sultanate</h1>
            <p>
              Discover hand-picked villas, beachfront estates, and prime developments across Muscat and Oman with absolute transparency.
            </p>
            <div className="w-full mt-2">
              <SearchBar
                locations={searchLocations}
                purposeOptions={filterData.purposeOptions}
                bedroomOptions={filterData.bedroomOptions}
                currencyCode={currencyCode}
              />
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
        {areas.length === 0 ? (
          <EmptyState
            title="No locations found"
            description="No prime locations available at the moment."
            icon={
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {areas.map((loc: any, i: number) => (
              <Reveal key={loc.id} delay={i * 50}>
                <LocationCard location={loc} />
              </Reveal>
            ))}
          </div>
        )}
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
                <PropertyCard property={p} brand={brand} />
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
            {(() => {
              const editorialImgUrl = '/images/interior-living.png'
              const hasImage = Boolean(editorialImgUrl)
              return hasImage ? (
                <img
                  src={editorialImgUrl}
                  alt="Bright minimalist living room in a modern Oman apartment with sea views"
                  className="editorial-image"
                />
              ) : (
                <div className="editorial-image flex flex-col items-center justify-center bg-gradient-to-br from-primary/15 via-base-200 to-base-300 text-primary p-8 text-center rounded-xl min-h-[340px]">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 opacity-70">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span className="text-sm font-bold tracking-wider uppercase opacity-80">RealEstate.om Standard</span>
                  <span className="text-xs text-base-content/60 mt-1">Verified Living Standards in Oman</span>
                </div>
              )
            })()}
          </Reveal>
        </div>
      </section>

      {/* ── Latest listings ── */}
      <section className="section">
        <Reveal>
          <SectionHeader
            title="Newly Listed"
            eyebrow="Just Added"
            link={{ href: '/properties', label: 'View all properties →' }}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {latest.map((p, i) => (
              <Reveal key={p.id} delay={i * 60}>
                <PropertyCard property={p} brand={brand} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Social Proof & Trust Badges ── */}
      <section className="section bg-base-100 py-12 border-t border-b border-base-200">
        <Reveal>
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-10">
            <span className="section-eyebrow" style={{ color: 'var(--primary)', fontWeight: 800 }}>Trusted in the Sultanate</span>
            <h2 className="text-2xl md:text-3xl font-bold text-base-content mt-1">What Our Clients Say</h2>
            <p className="text-sm text-base-content/70 mt-2">
              We guide families, investors, and expatriates to find their ideal residences across Muscat and coastal Oman.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            {
              quote: "RealEstate.om made purchasing our villa in Al Mouj a seamless experience. The listings are 100% genuine and the agent's transparency was refreshing.",
              author: "Tariq Al-Said",
              role: "Private Investor",
              location: "Muscat"
            },
            {
              quote: "The only platform in Oman where we didn't waste time on stale or duplicate listings. Every detail, from the size to the title deed, was completely verified.",
              author: "Sarah Harrison",
              role: "Expatriate Homeowner",
              location: "Jebel Sifah"
            },
            {
              quote: "As a property owner, listing with them was the best decision. Their focus on luxury standards and certified advisors attracted qualified buyers within weeks.",
              author: "Faisal Al-Balushi",
              role: "Developer",
              location: "Qurum"
            }
          ].map((item, i) => (
            <Reveal key={item.author} delay={item.author === "Sarah Harrison" ? 100 : i * 50}>
              <div className="card bg-base-200/50 border border-base-200/80 rounded-2xl p-6 flex flex-col justify-between h-full">
                <p className="text-base-content/80 text-sm leading-relaxed italic">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3 mt-6 pt-4 border-t border-base-200/50">
                  <div className="avatar placeholder">
                    <div className="bg-primary text-primary-content rounded-full w-9 h-9 flex items-center justify-center font-bold text-sm">
                      {item.author[0]}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-base-content leading-none">{item.author}</h4>
                    <span className="text-xs text-base-content/60 mt-1 block">{item.role} · {item.location}</span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Trust Badges Bar */}
        <Reveal delay={120}>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12 pt-8 border-t border-base-200">
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <div>
                <span className="block text-xs font-bold text-base-content uppercase tracking-wider">RERA Certified Broker</span>
                <span className="block text-[10px] text-base-content/60">License No. 1042/2026</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <div>
                <span className="block text-xs font-bold text-base-content uppercase tracking-wider">100% Title Deed Audited</span>
                <span className="block text-[10px] text-base-content/60">Verified Property Authenticity</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <div>
                <span className="block text-xs font-bold text-base-content uppercase tracking-wider">Sultanate Premier Agency</span>
                <span className="block text-[10px] text-base-content/60">Excellence in Omani Real Estate</span>
              </div>
            </div>
          </div>
        </Reveal>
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
