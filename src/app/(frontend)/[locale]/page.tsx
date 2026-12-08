import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  cachedHomeLocations,
  cachedLatestProperties,
  cachedPublishedCount,
  cachedSearchFilterData,
} from '@/lib/cachedQueries'
import { getSiteSettings, getSiteBrand, buildPageMetadata } from '@/lib/siteSettings'
import type { PublicPropertyDTO } from '@/services/property.types'
import type { Metadata } from 'next'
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'home', path: '/', locale })
}

export default async function HomePage() {
  const locale = await getLocale()

  const propertiesResP = cachedLatestProperties(locale)
  const locationsResP = cachedHomeLocations(locale)
  const countResP = cachedPublishedCount()
  const filterDataP = cachedSearchFilterData(locale)
  const siteSettingsP = getSiteSettings()
  const brandP = getSiteBrand()

  const [propertiesRes, areas, countRes, filterData, siteSettings, brand] = await Promise.all([
    propertiesResP, locationsResP, countResP, filterDataP, siteSettingsP, brandP,
  ])


  const docs: PublicPropertyDTO[] = propertiesRes.docs ?? []
  const featured = docs.filter((p) => p.featured).slice(0, 6)
  const featuredIds = new Set(featured.map((p) => p.id))
  const latest = docs.filter((p) => !featuredIds.has(p.id)).slice(0, 6)
  const searchLocations = (filterData?.locations ?? []).map((loc: any) => ({
    id: loc.id,
    name: pickLocalized(loc.name, locale),
  }))
  const totalListings: number = countRes

  // Currency code from site settings, so the search bar shows the configured
  // currency (e.g. AED/USD) instead of a hardcoded OMR.
  const currencyCode = siteSettings?.currency?.defaultCurrencyCode || 'OMR'

  return (
    <div className="bg-base-100">
      <HeroSection
        searchLocations={searchLocations}
        purposeOptions={filterData?.purposeOptions ?? []}
        bedroomOptions={filterData?.bedroomOptions ?? []}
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


