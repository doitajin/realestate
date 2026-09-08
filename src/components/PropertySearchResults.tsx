import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData } from '@/services/property.service'
import { PropertyCard } from '@/components/PropertyCard'
import { FilterPanel } from '@/components/FilterPanel'
import { Pagination } from '@/components/Pagination'
import { SortSelect } from '@/components/SortSelect'
import { SaveThisSearchButton } from '@/components/SaveThisSearchButton'
import { EmptyState } from '@/components/EmptyState'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'
import { getSiteBrand } from '@/lib/siteSettings'
import type { PropertySearchParams } from '@/services/property.types'
import { getLocale, getTranslations } from 'next-intl/server'
import { pickLocalized } from '@/i18n/localized'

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
    lat: get('lat') ? Number(get('lat')) : undefined,
    lng: get('lng') ? Number(get('lng')) : undefined,
    radius: get('radius') ? Number(get('radius')) : undefined,
  }
}

export async function PropertySearchResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const params = parseParams(sp)
  const [payload, brand, locale, t, tProp, tFurn] = await Promise.all([
    getPayload({ config: await config }),
    getSiteBrand(),
    getLocale(),
    getTranslations('properties'),
    getTranslations('properties'),
    getTranslations('furnished'),
  ])
  await loadCurrencyConfig()

  const [result, filterData] = await Promise.all([
    searchProperties(payload, params, locale),
    getSearchFilterData(payload, locale),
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
    return pickLocalized(loc.name, locale, 'en')
  }

  const furnishName = (val?: string) => {
    if (!val) return undefined
    if (val === 'unfurnished') return tFurn('no')
    if (val === 'semi_furnished') return tFurn('partial')
    if (val === 'fully_furnished') return tFurn('yes')
    return val
  }

  const purposeName = (val?: string) => {
    if (!val) return undefined
    if (val === 'sale') return tProp('forSale')
    if (val === 'rent') return tProp('forRent')
    return val
  }

  const headingPurpose = purposeName(params.purpose) ?? (activePurpose === 'sale' ? tProp('forSale') : tProp('forRent'))

  const activeFilters: { label: string; param: string }[] = []
  if (getRaw('purpose')) activeFilters.push({ label: purposeName(getRaw('purpose')) ?? activePurpose, param: 'purpose' })
  if (getRaw('location')) activeFilters.push({ label: `${tProp('locationLabel')}: ${locName(getRaw('location'))}`, param: 'location' })
  if (getRaw('minPrice')) activeFilters.push({ label: `${tProp('minPrice', { defaultValue: 'Min price' })}: ${formatPrice(Number(getRaw('minPrice')))}`, param: 'minPrice' })
  if (getRaw('maxPrice')) activeFilters.push({ label: `${tProp('maxPrice', { defaultValue: 'Max price' })}: ${formatPrice(Number(getRaw('maxPrice')))}`, param: 'maxPrice' })
  if (getRaw('bedrooms')) activeFilters.push({ label: `${getRaw('bedrooms')}+ ${tProp('beds', { count: Number(getRaw('bedrooms') ?? 1) })}`, param: 'bedrooms' })
  if (getRaw('propertyType')) activeFilters.push({ label: tProp('type'), param: 'propertyType' })
  if (getRaw('furnished')) activeFilters.push({ label: `${tProp('furnished')}: ${furnishName(getRaw('furnished')) ?? getRaw('furnished')}`, param: 'furnished' })
  if (getRaw('lat') && getRaw('lng')) {
    const km = getRaw('radius') ? Math.round(Number(getRaw('radius')) / 1000) : 5
    activeFilters.push({ label: `${tProp('nearMe')} · ${km} km`, param: '__geo' })
  }

  const removeParam = (key: string) => {
    const out = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (key === '__geo') {
        if (k === 'lat' || k === 'lng' || k === 'radius') continue
        if (k === 'sort' && (Array.isArray(v) ? v[0] : v) === 'distance') continue
      } else if (k === key) {
        continue
      }
      const val = Array.isArray(v) ? v[0] : v
      if (val != null && val !== '') out.set(k, String(val))
    }
    const s = out.toString()
    return `/properties/search${s ? '?' + s : ''}`
  }

  return (
    <div className="bg-base-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="lg:w-80 lg:shrink-0">
            <FilterPanel
              types={filterData.types}
              locations={filterData.locations}
              purposeOptions={filterData.purposeOptions}
              bedroomOptions={filterData.bedroomOptions}
              furnishingOptions={filterData.furnishingOptions}
              params={sp as Record<string, string>}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl font-semibold">
                  {`${t('properties')} — ${headingPurpose}`}
                </h1>
                <p className="mt-1 text-sm text-base-content/60">{tProp('foundN', { count: result.totalDocs })}</p>
              </div>
              <SortSelect basePath="/properties/search" />
              {result.docs.length > 0 && <SaveThisSearchButton />}
            </div>

            {activeFilters.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {activeFilters.map((f) => (
                  <span
                    key={f.param}
                    className="flex items-center gap-1 bg-primary/10 px-3 py-1 text-sm text-primary"
                  >
                    {f.label}
                    <Link
                      href={removeParam(f.param)}
                      aria-label={`Remove ${f.label}`}
                      className="flex h-4 w-4 items-center justify-center hover:bg-primary/20"
                    >
                      &times;
                    </Link>
                  </span>
                ))}
                <Link href="/properties" className="link link-primary ml-1 text-sm">
                  {t('clearFilters')}
                </Link>
              </div>
            )}

            {result.docs.length === 0 ? (
              <EmptyState
                title={tProp('noResultsTitle')}
                description={tProp('noResultsDescription')}
                action={{ href: '/properties', label: t('clearFilters') }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {result.docs.map((p) => (
                  <PropertyCard key={p.id} property={p} brand={brand} />
                ))}
              </div>
            )}

            <div className="mt-8 flex justify-center">
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                basePath="/properties/search"
                params={sp as Record<string, string>}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}