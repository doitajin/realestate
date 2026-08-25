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
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col gap-10">
      {/* Breadcrumb */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumb">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li>
            <Link href="/locations" className="hover:text-primary transition-colors">
              Locations
            </Link>
          </li>
          {chain.map((anc) => (
            <li key={anc.id}>
              <Link href={`/locations/${anc.slug}`} className="hover:text-primary transition-colors">
                {locText(anc.name)}
              </Link>
            </li>
          ))}
          <li className="font-semibold text-base-content">{name}</li>
        </ul>
      </nav>

      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-base-200">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
              {TYPE_LABELS[location.type] ?? location.type}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight">
            {name}
          </h1>
          {description && (
            <p className="text-base sm:text-lg text-base-content/70 leading-relaxed">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="stats bg-base-100 border border-base-200 shadow-2xs rounded-2xl">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Listings
              </div>
              <div className="stat-value text-2xl font-display font-bold text-primary">
                {properties.length}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sub-areas */}
      {children.length > 0 && (
        <section className="flex flex-col gap-6">
          <div>
            <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <span className="h-px w-6 bg-primary/60" />
              Sub-areas
            </span>
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">Areas in {name}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {children.map((c: any) => (
              <LocationCard key={c.id} location={c} />
            ))}
          </div>
        </section>
      )}

      {/* Properties */}
      <section className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              <span className="h-px w-6 bg-primary/60" />
              Inventory
            </span>
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">Properties in {name}</h2>
          </div>
          <Link
            href={`/properties/search?location=${location.id}`}
            className="link link-primary font-medium whitespace-nowrap"
          >
            View all listings →
          </Link>
        </div>

        {properties.length === 0 ? (
          <EmptyState
            title="No listings yet"
            description="There are no listings available in this area at the moment."
            icon={
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="m3 9 18 0" />
                <path d="m9 21 0-12" />
              </svg>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>
    </article>
  )
}