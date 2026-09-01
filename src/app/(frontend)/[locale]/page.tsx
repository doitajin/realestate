import { getPayload } from 'payload'
import config from '@/payload.config'
import { searchProperties, getSearchFilterData } from '@/services/property.service'
import { getSiteSettings, getSiteBrand } from '@/lib/siteSettings'
import type { PublicPropertyDTO } from '@/services/property.types'
import { HeroSection } from '@/components/home/HeroSection'
import { BrowseLocationsSection } from '@/components/home/BrowseLocationsSection'
import { FeaturedPropertiesSection } from '@/components/home/FeaturedPropertiesSection'
import { WhyUsSection } from '@/components/home/WhyUsSection'
import { LatestPropertiesSection } from '@/components/home/LatestPropertiesSection'
import { TestimonialsSection } from '@/components/home/TestimonialsSection'
import { LocationCtaBand } from '@/components/home/LocationCtaBand'
import { getLocale } from 'next-intl/server'
import { pickLocalized } from '@/i18n/localized'

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

export default async function HomePage() {
  const [payload, locale] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
  ])

  const t0 = Date.now()
  console.log('[HomePage] starting queries')

  const propertiesResP = searchProperties(payload, { sort: 'newest', limit: 18 }, locale).catch(() => emptyResult)
  const locationsResP = payload
    .find({
      collection: 'locations',
      where: { isActive: { equals: true }, type: { in: ['area', 'city', 'neighborhood', 'governorate'] } },
      limit: 8,
      depth: 1,
      sort: 'sortOrder',
      locale: locale as any,
      select: { id: true, name: true, slug: true, type: true, image: true },
    })
    .catch(() => ({ docs: [] as any[] }))
  const countResP = payload
    .count({ collection: 'properties', where: { status: { equals: 'published' } } })
    .then((r) => r.totalDocs)
    .catch(() => 0)
  const filterDataP = getSearchFilterData(payload, locale)
  const siteSettingsP = getSiteSettings()
  const brandP = getSiteBrand()

  propertiesResP.then(() => console.log(`[HomePage] searchProperties done in ${Date.now() - t0}ms`))
  locationsResP.then(() => console.log(`[HomePage] locations done in ${Date.now() - t0}ms`))
  countResP.then(() => console.log(`[HomePage] count done in ${Date.now() - t0}ms`))
  filterDataP.then(() => console.log(`[HomePage] filterData done in ${Date.now() - t0}ms`))
  siteSettingsP.then(() => console.log(`[HomePage] siteSettings done in ${Date.now() - t0}ms`))
  brandP.then(() => console.log(`[HomePage] brand done in ${Date.now() - t0}ms`))

  const [propertiesRes, locationsRes, countRes, filterData, siteSettings, brand] = await Promise.all([
    propertiesResP, locationsResP, countResP, filterDataP, siteSettingsP, brandP,
  ])
  console.log(`[HomePage] ALL queries done in ${Date.now() - t0}ms`)

  const featured = propertiesRes.docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = propertiesRes.docs.filter((p) => !featuredIds.has(p.id)).slice(0, 6)
  const searchLocations = filterData.locations.map((loc: any) => ({
    id: loc.id,
    name: pickLocalized(loc.name, locale),
  }))
  const areas = locationsRes.docs.filter((loc: any) =>
    ['area', 'city', 'neighborhood', 'governorate'].includes(loc.type),
  )
  const totalListings: number = countRes

  // Currency code from site settings, so the search bar shows the configured
  // currency (e.g. AED/USD) instead of a hardcoded OMR.
  const currencyCode = siteSettings?.currency?.defaultCurrencyCode || 'OMR'

  return (
    <div className="bg-base-100">
      <HeroSection
        searchLocations={searchLocations}
        purposeOptions={filterData.purposeOptions}
        bedroomOptions={filterData.bedroomOptions}
        currencyCode={currencyCode}
      />
      <BrowseLocationsSection areas={areas} />
      <FeaturedPropertiesSection featured={featured} brand={brand} />
      <WhyUsSection totalListings={totalListings} />
      <LatestPropertiesSection latest={latest} brand={brand} />
      <TestimonialsSection />
      <LocationCtaBand />
    </div>
  )
}
