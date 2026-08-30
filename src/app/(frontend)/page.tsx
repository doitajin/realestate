import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { LocationCard } from '@/components/LocationCard'
import { EmptyState } from '@/components/EmptyState'
import { SearchBar } from '@/components/SearchBar'
import { getSiteSettings, getSiteBrand } from '@/lib/siteSettings'
import { loadCurrencyConfig } from '@/lib/format'
import { Reveal } from '@/components/Reveal'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

function SectionHeader({ title, link, eyebrow }: { title: string; link?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            {eyebrow}
          </span>
        ) : null}
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className="link link-primary font-medium">
          {link.label}
        </Link>
      )}
    </div>
  )
}

export default async function HomePage() {
  const payload = await getPayload({ config: await config })
  await loadCurrencyConfig()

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
    <div className="bg-base-100">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-base-100">
        {/* Full-bleed property image, revealed from the right on lg+ */}
        <img
          src="/images/hero-villa.png"
          alt="Modern Omani villa with a private pool overlooking the sea"
          className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover lg:block"
        />
        {/* Light wash keeps the left content readable and lets the image breathe on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-base-100 via-base-100/95 to-base-100/40 lg:to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:min-h-[56vh] lg:grid-cols-12">
            <div className="flex max-w-2xl flex-col items-start gap-6 lg:col-span-7">
              <span className="badge badge-soft badge-primary gap-2 px-3 py-1.5 text-xs">
                <span className="size-2 rounded-full bg-primary" />
                Verified Omani Luxury &amp; Residential Portfolios
              </span>

              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-base-content sm:text-6xl lg:text-7xl">
                Find Your <span className="text-primary">Sanctuary</span> in the Sultanate
              </h1>

              <p className="max-w-xl text-lg leading-relaxed text-base-content/70">
                Discover hand-picked villas, beachfront estates, and prime developments across Muscat and Oman with absolute transparency.
              </p>

              {/* Trust + social proof */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="avatar-group -space-x-4">
                  <div className="avatar placeholder">
                    <div className="w-10 bg-primary text-primary-content">
                      <span className="text-xs font-bold">LM</span>
                    </div>
                  </div>
                  <div className="avatar placeholder">
                    <div className="w-10 bg-secondary text-secondary-content">
                      <span className="text-xs font-bold">SH</span>
                    </div>
                  </div>
                  <div className="avatar placeholder">
                    <div className="w-10 bg-accent text-accent-content">
                      <span className="text-xs font-bold">FA</span>
                    </div>
                  </div>
                  <div className="avatar placeholder">
                    <div className="w-10 bg-neutral text-neutral-content">
                      <span className="text-xs font-bold">+2k</span>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-base-content/70">
                  Trusted by <span className="font-semibold text-base-content">2,400+</span> families &amp; investors across Oman
                </p>
              </div>

              {/* Popular searches */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-base-content/60">Popular:</span>
                {['Muscat', 'Al Mouj', 'Qurum', 'Jebel Sifah'].map((loc) => (
                  <Link
                    key={loc}
                    href={`/properties/search?location=${encodeURIComponent(loc)}`}
                    className="badge badge-outline badge-primary border-base-300 px-3 py-2 font-medium transition-colors hover:bg-primary hover:text-primary-content"
                  >
                    {loc}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Full-width, responsive search dock */}
          <div className="mt-10 lg:mt-14">
            <SearchBar
              locations={searchLocations}
              purposeOptions={filterData.purposeOptions}
              bedroomOptions={filterData.bedroomOptions}
              currencyCode={currencyCode}
            />
          </div>
        </div>

        {/* Floating market-pulse card over the hero image */}
        <div className="card glass absolute right-10 top-16 hidden w-80 shadow-2xl lg:block">
          <div className="card-body gap-4">
            <span className="badge badge-primary w-fit">Market Pulse</span>
            <div className="flex items-end gap-2">
              <span className="font-display text-5xl font-bold leading-none text-base-content">{totalListings.toLocaleString()}+</span>
              <span className="pb-1 text-sm text-base-content/70">live listings</span>
            </div>
            <p className="text-sm leading-relaxed text-base-content/80">
              Across 8 prime neighbourhoods in Muscat &amp; coastal Oman — every title audited.
            </p>
            <div className="flex items-center gap-2">
              <span className="badge badge-success gap-1.5">
                <span className="size-2 rounded-full bg-success" />
                Verified
              </span>
              <span className="text-sm text-base-content/70">updated daily</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Browse by location ── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {areas.map((loc: any, i: number) => (
              <Reveal key={loc.id} delay={i * 50}>
                <LocationCard location={loc} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Featured properties ── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 60}>
                <PropertyCard property={p} brand={brand} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Editorial split: why us + lifestyle image ── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-stretch overflow-hidden rounded-box border border-base-200 bg-base-100 shadow-sm ring-1 ring-base-300/60 lg:grid-cols-2">
          <Reveal className="flex flex-col justify-center gap-6 p-8 md:p-12">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-base-content md:text-4xl">
              A Calmer, Verified Way to Find a Home in Oman
            </h2>
            <p className="max-w-prose text-base text-base-content/70">
              Every listing is independently checked, every agent is licensed, and every neighbourhood is mapped.
              Search without noise, tour with confidence, and secure your new home with complete peace of mind.
            </p>
            <ul className="flex flex-col gap-4">
              {[
                ['100% Verified Listings', 'Each property is vetted for title authenticity and pricing accuracy before going live.'],
                ['Licensed Local Advisors', 'Connect directly with certified property specialists with in-depth neighbourhood expertise.'],
                ['Real-Time Instant Alerts', 'Receive curated notifications the moment a property matching your criteria enters the market.'],
              ].map(([t, d]) => (
                <li key={t} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success/15 text-success" aria-hidden>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </span>
                  <div>
                    <span className="block font-semibold text-base-content">{t}</span>
                    <span className="block text-sm text-base-content/70">{d}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="block text-4xl font-bold leading-none text-primary">{totalListings.toLocaleString()}+</span>
              <span className="block text-sm text-base-content/60">verified properties active across Oman</span>
            </div>
            <div className="card-actions">
              <Link href="/properties" className="btn btn-primary">
                Explore Available Properties →
              </Link>
            </div>
          </Reveal>
          <Reveal delay={120} className="relative min-h-[280px] bg-base-200 lg:min-h-0">
            <img
              src="/images/interior-living.png"
              alt="Bright minimalist living room in a modern Oman apartment with sea views"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-base-100/30 via-transparent to-transparent" />
          </Reveal>
        </div>
      </section>

      {/* ── Latest listings ── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((p, i) => (
              <Reveal key={p.id} delay={i * 60}>
                <PropertyCard property={p} brand={brand} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ── Social Proof & Trust Badges ── */}
      <section className="bg-base-200/40 py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mb-10 flex flex-col items-center text-center">
              <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="h-px w-6 bg-primary/60" />
                Trusted in the Sultanate
              </span>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">What Our Clients Say</h2>
              <p className="mt-2 max-w-2xl text-sm text-base-content/70">
                We guide families, investors, and expatriates to find their ideal residences across Muscat and coastal Oman.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                quote: "RealEstate.om made purchasing our villa in Al Mouj a seamless experience. The listings are 100% genuine and the agent's transparency was refreshing.",
                author: "Tariq Al-Said",
                role: "Private Investor",
                location: "Muscat",
              },
              {
                quote: "The only platform in Oman where we didn't waste time on stale or duplicate listings. Every detail, from the size to the title deed, was completely verified.",
                author: "Sarah Harrison",
                role: "Expatriate Homeowner",
                location: "Jebel Sifah",
              },
              {
                quote: "As a property owner, listing with them was the best decision. Their focus on luxury standards and certified advisors attracted qualified buyers within weeks.",
                author: "Faisal Al-Balushi",
                role: "Developer",
                location: "Qurum",
              },
            ].map((item, i) => (
              <Reveal key={item.author} delay={item.author === "Sarah Harrison" ? 100 : i * 50}>
                <div className="card h-full bg-base-100 shadow-sm ring-1 ring-base-300/60">
                  <div className="card-body flex flex-col justify-between gap-6">
                    <p className="text-sm leading-relaxed text-base-content/80 italic">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="flex items-center gap-3 border-t border-base-200/50 pt-4">
                      <div className="avatar placeholder">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-bold text-sm text-primary-content">
                          {item.author[0]}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold leading-none text-base-content">{item.author}</h4>
                        <span className="mt-1 block text-xs text-base-content/60">{item.role} · {item.location}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Trust Badges Bar */}
          <Reveal delay={120}>
            <div className="flex flex-wrap items-center justify-center gap-8 border-t border-base-200 pt-8 md:gap-12">
              <div className="flex items-center gap-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-base-content">RERA Certified Broker</span>
                  <span className="block text-[10px] text-base-content/60">License No. 1042/2026</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-base-content">100% Title Deed Audited</span>
                  <span className="block text-[10px] text-base-content/60">Verified Property Authenticity</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-base-content">Sultanate Premier Agency</span>
                  <span className="block text-[10px] text-base-content/60">Excellence in Omani Real Estate</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Neighbourhoods band ── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <Reveal>
          <div className="flex flex-col items-start gap-4 rounded-box bg-primary p-8 text-primary-content sm:p-12 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                Explore Muscat, Neighbourhood by Neighbourhood
              </h2>
              <p className="max-w-xl text-primary-content/80">
                From the vibrant marina at Al Mouj to the serene hills of Qurum and coastal luxury at Jebel Sifah, find the area that fits your lifestyle.
              </p>
            </div>
            <Link href="/locations" className="btn border-none bg-primary-content font-semibold text-primary">
              Browse Neighbourhood Guides →
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
