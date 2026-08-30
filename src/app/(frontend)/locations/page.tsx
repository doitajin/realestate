import { getPayload } from 'payload'
import config from '@/payload.config'
import { LocationCard } from '@/components/LocationCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { buildPageMetadata } from '@/lib/siteSettings'

const TYPE_LABELS: Record<string, string> = {
  governorate: 'Governorates',
  wilayat: 'Wilayats',
  city: 'Cities',
  area: 'Areas',
  neighborhood: 'Neighborhoods',
  landmark: 'Landmarks',
}

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Locations',
    description: 'Browse properties across Oman by area.',
  })
}

export default async function LocationsPage() {
  const payload = await getPayload({ config: await config })

  const { docs: locations } = await payload
    .find({
      collection: 'locations',
      where: { isActive: { equals: true } },
      sort: 'sortOrder',
      limit: 200,
      depth: 0,
      locale: 'en',
    })
    .catch(() => ({ docs: [] as any[] }))

  // Count published properties per location.
  const { docs: properties } = await payload
    .find({
      collection: 'properties',
      where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
      limit: 500,
      depth: 0,
    })
    .catch(() => ({ docs: [] as any[] }))
  const counts = new Map<string, number>()
  for (const prop of properties) {
    if (!prop.location) continue
    const key = String((prop.location as any).id ?? prop.location)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const grouped: Record<string, any[]> = {}
  for (const loc of locations) {
    if (!grouped[loc.type]) grouped[loc.type] = []
    grouped[loc.type].push({ ...loc, propertyCount: counts.get(String(loc.id)) ?? 0 })
  }

  const order = ['governorate', 'wilayat', 'city', 'area', 'neighborhood', 'landmark']

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Locations' }]} />

      <PageHeader
        eyebrow="Explore Oman"
        title="Browse by Location"
        description="From coastal governorates to vibrant city districts and quiet neighborhoods, discover verified properties across every corner of Oman."
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Locations
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">{locations.length}</div>
            </div>
          </div>
        }
      />

      {order.map((type) => {
        const items = grouped[type]
        if (!items || items.length === 0) return null
        return (
          <section key={type} className="flex flex-col gap-6">
            <SectionHeader eyebrow={TYPE_LABELS[type]} title={TYPE_LABELS[type]} />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((loc) => (
                <LocationCard key={loc.id} location={loc} />
              ))}
            </div>
          </section>
        )
      })}
    </article>
  )
}
