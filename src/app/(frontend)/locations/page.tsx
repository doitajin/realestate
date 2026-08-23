import { getPayload } from 'payload'
import config from '@/payload.config'
import { LocationCard } from '@/components/LocationCard'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Locations',
  description: 'Browse properties across Oman by area.',
})

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

const TYPE_LABELS: Record<string, string> = {
  governorate: 'Governorates',
  wilayat: 'Wilayats',
  city: 'Cities',
  area: 'Areas',
  neighborhood: 'Neighborhoods',
  landmark: 'Landmarks',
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
    <div>
      <h1>Browse by Location</h1>
      <p className="muted">Find properties across Oman, from governorate down to neighborhood.</p>

      {order.map((type) => {
        const items = grouped[type]
        if (!items || items.length === 0) return null
        return (
          <section key={type} className="section">
            <h2>{TYPE_LABELS[type] ?? type}</h2>
            <div className="property-grid">
              {items.map((loc) => (
                <LocationCard key={loc.id} location={loc} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}