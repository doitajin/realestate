import { authenticate } from '../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { PropertyCard } from '@/components/PropertyCard'
import { searchProperties } from '@/services/property.service'
import type { PublicPropertyDTO } from '@/services/property.types'

export const dynamic = 'force-dynamic'

export default async function FavoritesPage() {
  const payload = await getPayload({ config: await config })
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
      currency: p.currency ?? 'OMR',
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
    <div className="dashboard">
      <h1>My Favorites</h1>
      {properties.length === 0 ? (
        <p className="muted">You have no saved properties yet.</p>
      ) : (
        <div className="property-grid">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  )
}
