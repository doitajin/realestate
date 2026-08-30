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

export const dynamic = 'force-dynamic'

const emptyResult = { docs: [] as PublicPropertyDTO[], totalDocs: 0 }

export default async function HomePage() {
  const payload = await getPayload({ config: await config })

  // Single batch: fetch all homepage data in parallel
  const [
    propertiesRes,
    locationsRes,
    countRes,
    filterData,
    siteSettings,
    brand,
  ] = await Promise.all([
    // Fetch enough properties for both featured (up to 6) and latest (up to 6) sections
    searchProperties(payload, { sort: 'newest', limit: 18 }, 'en').catch(() => emptyResult),
    payload
      .find({
        collection: 'locations',
        where: { isActive: { equals: true }, type: { in: ['area', 'city', 'neighborhood', 'governorate'] } },
        limit: 8,
        depth: 1,
        sort: 'sortOrder',
        select: { id: true, name: true, slug: true, type: true, image: true },
      })
      .catch(() => ({ docs: [] as any[] })),
    payload
      .find({ collection: 'properties', where: { status: { equals: 'published' } }, limit: 1, depth: 0, select: { id: true } })
      .then((r: any) => r.totalDocs)
      .catch(() => 0),
    getSearchFilterData(payload, 'en'),
    getSiteSettings(),
    getSiteBrand(),
    // Note: loadCurrencyConfig() is already called in layout.tsx — no need to repeat it here
  ])

  const featured = propertiesRes.docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = propertiesRes.docs.filter((p) => !featuredIds.has(p.id)).slice(0, 6)
  const searchLocations = filterData.locations.map((loc: any) => ({
    id: loc.id,
    name: loc.name?.en ?? loc.name,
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
