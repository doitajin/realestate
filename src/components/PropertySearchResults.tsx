import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { FilterPanel } from '@/components/FilterPanel'
import { Pagination } from '@/components/Pagination'
import { SortSelect } from '@/components/SortSelect'
import { EmptyState } from '@/components/EmptyState'
import { formatPrice } from '@/lib/format'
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

  const [result, filterData] = await Promise.all([
    searchProperties(payload, params, 'en'),
    getSearchFilterData(payload, 'en'),
  ])

  const activePurpose = params.purpose === 'rent' ? 'rent' : 'sale'

  const getRaw = (k: string): string | undefined => {
    const v = (sp as Record<string, string | string[]>)[k]
    return Array.isArray(v) ? v[0] : v
  }

  const locName = (id?: string) => {
    if (!id) return undefined
    const loc = filterData.locations.find((l: any) => String(l.id) === String(id))
    if (!loc) return id
    return typeof loc.name === 'string' ? loc.name : (loc.name as any)?.en ?? id
  }

  const furnishName = (val?: string) => {
    if (!val) return undefined
    const found = filterData.furnishingOptions.find((f) => f.value === val)
    return found ? found.label : val
  }

  const purposeName = (val?: string) => {
    if (!val) return undefined
    const found = filterData.purposeOptions.find((p) => p.value === val)
    return found ? found.label : (val === 'rent' ? 'For Rent' : 'For Sale')
  }

  const activeFilters: { label: string; param: string }[] = []
  if (getRaw('purpose')) activeFilters.push({ label: purposeName(getRaw('purpose')) ?? activePurpose, param: 'purpose' })
  if (getRaw('location')) activeFilters.push({ label: 'Area: ' + locName(getRaw('location')), param: 'location' })
  if (getRaw('minPrice')) activeFilters.push({ label: 'Min ' + formatPrice(Number(getRaw('minPrice'))), param: 'minPrice' })
  if (getRaw('maxPrice')) activeFilters.push({ label: 'Max ' + formatPrice(Number(getRaw('maxPrice'))), param: 'maxPrice' })
  if (getRaw('bedrooms')) activeFilters.push({ label: getRaw('bedrooms') + '+ beds', param: 'bedrooms' })
  if (getRaw('bathrooms')) activeFilters.push({ label: getRaw('bathrooms') + '+ baths', param: 'baths' })
  if (getRaw('propertyType')) activeFilters.push({ label: 'Type set', param: 'propertyType' })
  if (getRaw('furnished')) activeFilters.push({ label: 'Furnished: ' + (furnishName(getRaw('furnished')) ?? getRaw('furnished')), param: 'furnished' })

  const removeParam = (key: string) => {
    const out = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (k === key) continue
      const val = Array.isArray(v) ? v[0] : v
      if (val != null && val !== '') out.set(k, String(val))
    }
    const s = out.toString()
    return `/properties/search${s ? '?' + s : ''}`
  }

  const headingPurpose = purposeName(params.purpose) ?? (activePurpose === 'sale' ? 'For Sale' : 'For Rent')

  return (
    <div className="bg-base-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-2xl font-semibold">
            {headingPurpose.startsWith('For ') ? `Properties ${headingPurpose}` : `Properties for ${headingPurpose}`} ({result.totalDocs})
          </h1>
          <div className="space-x-2">
            <SortSelect basePath="/properties/search" className="hidden sm:block" />
          </div>
        </div>
        <div className="block sm:hidden mt-4">
          <SortSelect basePath="/properties/search" />
        </div>

        {activeFilters.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {activeFilters.map((f) => (
              <div key={f.param} className="flex items-center gap-1 bg-primary/10 text-primary rounded-full px-3 py-1">
                <span>{f.label}</span>
                <button
                  type="button"
onClick={() => {
                  const url = new URL(window.location.href)
                  url.searchParams.delete(f.param)
                  window.history.replaceState({}, '', url)
                  window.dispatchEvent(new Event('urlchange'))
                }}
                  className="btn btn-ghost btn-circle btn-sm ml-2"
                  aria-label={`Remove ${f.label}`}
                >
                  ×
                </button>
              </div>
            ))}
            <Link
              href="/properties"
              className="link link-primary ml-4"
            >
              Clear all
            </Link>
          </div>
        )}

        {result.docs.length === 0 ? (
          <EmptyState
            title="No properties match your filters"
            description="Try widening your search or removing a filter to see more homes."
            action={{ href: '/properties', label: 'Clear all filters' }}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.docs.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath="/properties/search"
            params={sp as Record<string, string>}
          />
        </div>
      </div>
    </div>
  )
}