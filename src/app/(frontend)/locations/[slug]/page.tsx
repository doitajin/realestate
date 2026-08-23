import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { PropertyCard } from '@/components/PropertyCard'
import { EmptyState } from '@/components/EmptyState'
import { LocationCard } from '@/components/LocationCard'
import { searchProperties } from '@/services/property.service'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

const TYPE_LABELS: Record<string, string> = {
  governorate: 'Governorate',
  wilayat: 'Wilayat',
  city: 'City',
  area: 'Area',
  neighborhood: 'Neighborhood',
  landmark: 'Landmark',
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'locations',
    where: { slug: { equals: slug }, isActive: { equals: true } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const location = docs[0]
  if (!location) return buildPageMetadata({ title: 'Location not found' })
  const name = locText((location as any).name) || 'Location'
  return buildPageMetadata({
    title: `Properties in ${name}`,
    description: locText((location as any).description)?.slice(0, 160) || undefined,
    path: `/locations/${slug}`,
  })
}

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })

  const { docs } = await payload.find({
    collection: 'locations',
    where: { slug: { equals: slug }, isActive: { equals: true } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })
  const location = docs[0] as any
  if (!location) notFound()

  const name = locText(location.name)
  const description = locText(location.description)

  // Resolve parent chain for the breadcrumb.
  const chain: any[] = []
  let node = location
  let guard = 0
  while (node.parent && guard < 5) {
    chain.unshift(node.parent)
    node = node.parent
    guard++
  }

  // Child locations.
  const { docs: children } = await payload
    .find({
      collection: 'locations',
      where: { parent: { equals: location.id }, isActive: { equals: true } },
      sort: 'sortOrder',
      limit: 100,
      depth: 0,
      locale: 'en',
    })
    .catch(() => ({ docs: [] as any[] }))

  const { docs: properties } = await searchProperties(
    payload,
    { location: location.id, sort: 'newest', limit: 12 },
    'en',
  ).catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 1, page: 1, limit: 12 }))

  return (
    <article>
      <nav className="breadcrumb">
        <Link href="/">Home</Link> / <Link href="/locations">Locations</Link>
        {chain.map((anc) => (
          <span key={anc.id}>
            {' '}
            / <Link href={`/locations/${anc.slug}`}>{locText(anc.name)}</Link>
          </span>
        ))}
        <span>
          {' '}
          / <span>{name}</span>
        </span>
      </nav>

      <div className="project-header">
        <h1>{name}</h1>
        <p className="property-location">{TYPE_LABELS[location.type] ?? location.type}</p>
      </div>

      {description && (
        <section className="section">
          <h2>About {name}</h2>
          <p>{description}</p>
        </section>
      )}

      {children.length > 0 && (
        <section className="section">
          <h2>Areas in {name}</h2>
          <div className="property-grid">
            {children.map((c: any) => (
              <LocationCard key={c.id} location={c} />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Properties in {name}</h2>
          <Link href={`/properties/search?location=${location.id}`}>View all</Link>
        </div>
        {properties.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="There are no listings available in this area at the moment."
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
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>
    </article>
  )
}