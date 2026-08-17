import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { FilterPanel } from '@/components/FilterPanel'
import { Pagination } from '@/components/Pagination'
import { SortSelect } from '@/components/SortSelect'
import type { PropertySearchParams } from '@/services/property.types'

export const dynamic = 'force-dynamic'

function parseParams(searchParams: Record<string, string | string[] | undefined>): PropertySearchParams {
  const get = (k: string) => {
    const v = searchParams[k]
    return Array.isArray(v) ? v[0] : v
  }
  return {
    purpose: get('purpose') ?? 'sale',
    propertyType: get('propertyType'),
    location: get('location'),
    project: get('project'),
    developer: get('developer'),
    assignedAgent: get('agent'),
    minPrice: get('minPrice') ? Number(get('minPrice')) : undefined,
    maxPrice: get('maxPrice') ? Number(get('maxPrice')) : undefined,
    bedrooms: get('bedrooms') ? Number(get('bedrooms')) : undefined,
    bathrooms: get('bathrooms') ? Number(get('bathrooms')) : undefined,
    minArea: get('minArea') ? Number(get('minArea')) : undefined,
    furnished: get('furnished'),
    sort: get('sort') ?? 'newest',
    page: get('page') ? Number(get('page')) : 1,
    limit: 12,
  }
}

export async function PropertySearchResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const params = parseParams(sp)
  const payload = await getPayload({ config: await config })

  const [result, types, locations] = await Promise.all([
    searchProperties(payload, params, 'en'),
    payload
      .find({ collection: 'property-types', where: { enabled: { equals: true } }, depth: 0, limit: 50 })
      .catch(() => ({ docs: [] as any[] })),
    payload
      .find({ collection: 'locations', where: { isActive: { equals: true } }, depth: 0, limit: 100 })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const activePurpose = params.purpose === 'rent' ? 'rent' : 'sale'

  return (
    <div className="listing">
      <FilterPanel
        types={types.docs}
        locations={locations.docs}
        params={sp as Record<string, string>}
      />
      <div className="listing-results">
        <div className="listing-head">
          <h1>{activePurpose === 'sale' ? 'Properties for Sale' : 'Properties for Rent'}</h1>
          <span className="muted">{result.totalDocs} properties</span>
          <SortSelect basePath="/properties/search" />
        </div>

        {result.docs.length === 0 ? (
          <p className="empty">No properties match your filters.</p>
        ) : (
          <div className="property-grid">
            {result.docs.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath="/properties/search"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
