import { getPayload } from 'payload'
import config from '@/payload.config'
import { LocationCard } from '@/components/LocationCard'
import { buildPageMetadata } from '@/lib/siteSettings'
import Link from 'next/link'
import { FaMapLocationDot } from 'react-icons/fa6'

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
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col gap-10">
      {/* Breadcrumb */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumb">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li className="font-semibold text-base-content">Locations</li>
        </ul>
      </nav>

      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-base-200">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
              <FaMapLocationDot className="text-[10px]" /> Explore Oman
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight">
            Browse by Location
          </h1>
          <p className="text-base sm:text-lg text-base-content/70 leading-relaxed">
            From coastal governorates to vibrant city districts and quiet neighborhoods, discover verified
            properties across every corner of Oman.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="stats bg-base-100 border border-base-200 shadow-2xs rounded-2xl">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">Locations</div>
              <div className="stat-value text-2xl font-display font-bold text-primary">{locations.length}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Grouped sections */}
      {order.map((type) => {
        const items = grouped[type]
        if (!items || items.length === 0) return null
        return (
          <section key={type} className="flex flex-col gap-6">
            <div>
              <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="h-px w-6 bg-primary/60" />
                {TYPE_LABELS[type] ?? type}
              </span>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">{TYPE_LABELS[type] ?? type}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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