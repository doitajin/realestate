import { authenticate } from '../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { PropertyCard } from '@/components/PropertyCard'
import { searchProperties } from '@/services/property.service'
import { loadCurrencyConfig } from '@/lib/format'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

export default async function FavoritesPage() {
  const payload = await getPayload({ config: await config })
  await loadCurrencyConfig()
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')

  const favs = await payload.find({
    collection: 'favorites',
    where: { customer: { equals: user.id } },
    depth: 2,
    limit: 50,
  })

  const properties: PublicPropertyDTO[] = (favs.docs as any[])
    .map((f) => f.property)
    .filter(Boolean)
    .map((p) => ({
      id: p.id,
      title: p.title?.en ?? p.title ?? '',
      slug: p.slug,
      purpose: p.purpose,
      propertyType: p.propertyType
        ? { id: p.propertyType.id, name: p.propertyType.name?.en ?? p.propertyType.name, slug: p.propertyType.slug }
        : null,
      status: p.status,
      price: p.price,
      currency: p.currency,
      pricePeriod: p.pricePeriod,
      bedrooms: p.bedrooms ?? undefined,
      bathrooms: p.bathrooms ?? undefined,
      area: p.area ?? undefined,
      location: p.location
        ? { id: p.location.id, name: p.location.name?.en ?? p.location.name, slug: p.location.slug }
        : null,
      primaryImage: Array.isArray(p.media) && p.media[0] ? { url: p.media[0].url, alt: p.media[0].alt } : null,
      agent: p.assignedAgent
        ? { id: p.assignedAgent.id, name: p.assignedAgent.name?.en ?? p.assignedAgent.name }
        : null,
      featured: Boolean(p.featured),
    }))

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          My Favorites
        </h1>
        <p className="text-base-content/70">
          Properties you’ve saved for later.
        </p>
      </header>

      {properties.length === 0 ? (
        <div className="mt-10 card bg-base-200 shadow-sm">
          <div className="card-body items-center gap-3 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-base-300 text-base-content/70">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 12 5 5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />
              </svg>
            </span>
            <h2 className="card-title justify-center text-lg">No saved properties yet</h2>
            <p className="max-w-sm text-base-content/70">
              Tap the heart on any listing to save it here for quick access later.
            </p>
            <div className="card-actions mt-2">
              <a href="/properties" className="btn btn-primary btn-sm">
                Browse properties
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  )
}
