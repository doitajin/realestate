import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { SearchBar } from '@/components/SearchBar'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const payload = await getPayload({ config: await config })

  const featured = await searchProperties(
    payload,
    { sort: 'newest', limit: 6 },
    'en',
  ).catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 1, page: 1, limit: 6 }))

  const latest = await searchProperties(payload, { sort: 'newest', limit: 6 }, 'en').catch(
    () => ({ docs: [] as any[], totalDocs: 0, totalPages: 1, page: 1, limit: 6 }),
  )

  const { docs: locations } = await payload
    .find({
      collection: 'locations',
      where: { isActive: { equals: true }, type: { in: ['area', 'city', 'neighborhood'] } },
      limit: 100,
      depth: 0,
    })
    .catch(() => ({ docs: [] as any[] }))

  const searchLocations = locations.map((loc) => ({
    id: loc.id,
    name: loc.name?.en ?? loc.name,
  }))

  const areas = locations.filter((loc) => loc.type === 'area')

  return (
    <div className="home">
      <section className="hero">
        <h1>Find your place in Oman</h1>
        <p>Buy, rent and discover verified properties across Muscat and beyond.</p>
        <SearchBar locations={searchLocations} />
      </section>

      <section className="section">
        <h2>Browse by location</h2>
        <div className="chips">
          {areas.map((loc) => (
            <Link key={loc.id} className="chip" href={`/properties/search?location=${loc.id}`}>
              {loc.name?.en ?? loc.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Featured Properties</h2>
          <Link href="/properties">View all</Link>
        </div>
        <div className="property-grid">
          {featured.docs.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
          {featured.docs.length === 0 && <p className="muted">No featured properties yet.</p>}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Latest Listings</h2>
          <Link href="/properties">View all</Link>
        </div>
        <div className="property-grid">
          {latest.docs.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
          {latest.docs.length === 0 && <p className="muted">No listings yet.</p>}
        </div>
      </section>
    </div>
  )
}
