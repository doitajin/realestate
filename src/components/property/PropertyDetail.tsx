import React from 'react'
import { getLocale, getTranslations } from 'next-intl/server'
import { formatPrice } from '@/lib/format'
import { enumLabel, enumLabels } from '@/lib/enumLabels'
import { locText } from '@/lib/i18n-text'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { ShareBox } from '@/components/primitives/ShareBox'
import { PropertyGallery } from '@/components/PropertyGallery'
import { PropertyActionTabs } from '@/components/PropertyActionTabs'
import { ListingAssistant } from '@/components/ListingAssistant'
import { MobileEnquiryBar } from '@/components/MobileEnquiryBar'
import { PropertyHeader } from '@/components/property/PropertyHeader'
import { PropertyStatStrip } from '@/components/property/PropertyStatStrip'
import { PropertyOverviewSection } from '@/components/property/PropertyOverviewSection'
import { PropertyFactSheet, type FactRow } from '@/components/property/PropertyFactSheet'
import { FloorPlanList, type FloorPlanItem } from '@/components/property/FloorPlanList'
import { MediaEmbedList } from '@/components/property/MediaEmbedList'
import { AmenityFeatureBadges, type BadgeItem } from '@/components/property/AmenityFeatureBadges'
import { PropertyLocationSection } from '@/components/property/PropertyLocationSection'
import { PropertyDocumentList, type PropertyDocument } from '@/components/property/PropertyDocumentList'
import { AssignedAgentCard } from '@/components/property/AssignedAgentCard'
import { MortgageEstimator } from '@/components/property/MortgageEstimator'
import { ListingDisclaimer } from '@/components/property/ListingDisclaimer'
import { ReviewSection } from '@/components/reviews/ReviewSection'
import { buildAggregateRatingJsonLd } from '@/lib/reviewJsonLd'
import type { MapSettings } from '@/lib/map/settings'
import { canReadDocument } from '@/lib/documentAccess'
import { toListingAssistantContext, type toPublicProperty } from '@/lib/publicDto'
import { getAISettings, isAIConfigured, isAIPluginConfigured } from '@/lib/ai/config'

export async function PropertyDetail({
  property,
  user,
  mapSettings,
  slug,
}: {
  property: ReturnType<typeof toPublicProperty>
  user?: { role?: string } | null
  mapSettings: MapSettings
  slug: string
}) {
  const [t, te, locale] = await Promise.all([
    getTranslations('properties'),
    getTranslations('enums'),
    getLocale(),
  ])
  const p = property

  const title = locText(p.title, locale) || t('exclusiveListing')
  const aiAvailable = isAIPluginConfigured()
  const description = locText(p.description, locale)
  const shortDescription = locText(p.shortDescription, locale)
  const locationName = locText(p.location?.name, locale) || t('omanFallback')
  const locationSlug = p.location?.slug

  const galleryMedia = Array.isArray(p.propertyMedia) && p.propertyMedia.length > 0
    ? [...p.propertyMedia]
      .sort((a: any, b: any) => {
        const pa = a?.isPrimary ? 1 : 0
        const pb = b?.isPrimary ? 1 : 0
        if (pa !== pb) return pb - pa
        return (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0)
      })
      .map((pm: any) =>
        typeof pm.media === 'object' && pm.media !== null
          ? {
            ...pm.media,
            // `altText`/`caption` are localized fields — without `locText` the
            // `alt` prop becomes a `{en,ar}` object and renders as "[object Object]".
            alt: locText(pm.altText, locale) || locText(pm.caption, locale),
          }
          : pm.media,
      )
      .filter(Boolean)
    : []

  const priceLabel = formatPrice(p.price, p.currency, locale)
  const pricePeriodLabel =
    p.purpose === 'rent' || p.purpose === 'lease'
      ? p.pricePeriod === 'monthly'
        ? t('pricePerMonth')
        : p.pricePeriod === 'yearly'
          ? t('pricePerYear')
          : p.pricePeriod && p.pricePeriod !== 'total'
            ? t('pricePerPeriod', { period: enumLabel(te, 'pricePeriod', p.pricePeriod) })
            : ''
      : null
  const originalPriceLabel =
    typeof p.originalPrice === 'number' && p.originalPrice > p.price
      ? formatPrice(p.originalPrice, p.currency, locale)
      : null

  const addr = p.address || {}
  const addressLine = locText(addr.addressLine, locale)
  // `landmark` is a localized field — without `locText` it would be a `{en,ar}`
  // object and stringify to "[object Object]" inside the template literal.
  const landmark = locText(addr.landmark, locale) || null

  const areaUnit = p.areaUnit || 'sqm'
  const beds = typeof p.bedrooms === 'number' && p.bedrooms > 0 ? p.bedrooms : null
  const masterBeds = typeof p.masterBedrooms === 'number' && p.masterBedrooms > 0 ? p.masterBedrooms : null
  const baths = typeof p.bathrooms === 'number' && p.bathrooms > 0 ? p.bathrooms : null
  const guestBaths = typeof p.guestBathrooms === 'number' && p.guestBathrooms > 0 ? p.guestBathrooms : null
  const livingRooms = typeof p.livingRooms === 'number' && p.livingRooms > 0 ? p.livingRooms : null
  const diningRooms = typeof p.diningRooms === 'number' && p.diningRooms > 0 ? p.diningRooms : null
  const kitchens = typeof p.kitchens === 'number' && p.kitchens > 0 ? p.kitchens : null
  const maidRooms = typeof p.maidRooms === 'number' && p.maidRooms > 0 ? p.maidRooms : null
  const studyRooms = typeof p.studyRooms === 'number' && p.studyRooms > 0 ? p.studyRooms : null
  const parkingSpaces = typeof p.parkingSpaces === 'number' && p.parkingSpaces > 0 ? p.parkingSpaces : null

  const mainArea = p.area ? `${p.area} ${areaUnit}` : null
  const builtUpArea = p.builtUpArea ? `${p.builtUpArea} ${areaUnit}` : null
  const carpetArea = p.carpetArea ? `${p.carpetArea} ${areaUnit}` : null
  const plotArea = p.plotArea ? `${p.plotArea} ${areaUnit}` : null
  const balconyArea = p.balconyArea ? `${p.balconyArea} ${areaUnit}` : null

  const typeName = locText(p.propertyType?.name, locale) || null
  const subtypeName = locText(p.propertySubtype?.name, locale) || null
  const purposeName =
    p.purpose === 'sale' ? t('forSale') : p.purpose === 'rent' ? t('forRent') : t('forLease')

  const furnishingLabel =
    p.furnishing === 'fully_furnished'
      ? t('furnishingFully')
      : p.furnishing === 'semi_furnished'
        ? t('furnishingSemi')
        : p.furnishing === 'unfurnished'
          ? t('furnishingUnfurnished')
          : null

  const viewsList = enumLabels(te, 'viewType', p.viewType)
  const orientationLabel = enumLabel(te, 'orientation', p.orientation) || null

  const amenities = Array.isArray(p.amenities) ? (p.amenities as BadgeItem[]) : []
  const features = Array.isArray(p.features) ? (p.features as BadgeItem[]) : []
  const floorPlans = Array.isArray(p.floorPlans) ? p.floorPlans : []
  const videos = Array.isArray(p.videos) ? p.videos : []
  const virtualTours = Array.isArray(p.virtualTours) ? p.virtualTours : []

  const propertyDocuments: PropertyDocument[] = Array.isArray(p.propertyDocuments)
    ? p.propertyDocuments
      .filter((doc: any) => {
        if (!doc?.file?.url) return false
        return canReadDocument(doc.accessLevel, user?.role)
      })
      .map((doc: any) => ({
        id: doc.id,
        title: locText(doc.documentType?.name, locale) || t('propertyDocumentFallback'),
        url: doc.file.url,
      }))
    : []

  const projectObj = typeof p.project === 'object' && p.project !== null ? p.project : null
  const projectName = locText(projectObj?.name, locale)
  const projectSlug = projectObj?.slug
  const developerObj = typeof p.developer === 'object' && p.developer !== null ? p.developer : null
  const developerName = locText(developerObj?.name, locale)
  const developerSlug = developerObj?.slug

  const assignedAgent = p.assignedAgent
  const agentName = locText(assignedAgent?.name, locale) || t('propertySpecialist')
  const agentPhone = assignedAgent?.phone
  const agentEmail = assignedAgent?.email ?? null

  const effectiveArea =
    typeof p.builtUpArea === 'number' && p.builtUpArea > 0
      ? p.builtUpArea
      : typeof p.area === 'number' && p.area > 0
        ? p.area
        : null
  const pricePerSqmLabel =
    typeof p.price === 'number' && p.price > 0 && effectiveArea && p.priceType !== 'on_request'
      ? t('pricePerSqm', {
          price: formatPrice(Math.round(p.price / effectiveArea), p.currency, locale),
          unit: areaUnit,
        })
      : null
  const showMortgageEstimator =
    p.purpose === 'sale' && typeof p.price === 'number' && p.price > 0 && p.priceType !== 'on_request'

  const specs: FactRow[] = []
  if (furnishingLabel) specs.push({ label: t('specFurnishing'), value: furnishingLabel })
  if (typeof p.floorNumberLevel === 'number') {
    const floorValue =
      p.floorNumberLevel === 0
        ? t('specGroundFloor')
        : p.totalFloors
          ? t('specFloorNOfM', { n: p.floorNumberLevel, total: p.totalFloors })
          : t('specFloorN', { n: p.floorNumberLevel })
    specs.push({ label: t('specFloorLevel'), value: floorValue })
  }
  if (orientationLabel) specs.push({ label: t('specOrientation'), value: orientationLabel })
  if (viewsList.length > 0) specs.push({ label: t('specView'), value: viewsList.join(', ') })
  if (parkingSpaces)
    specs.push({ label: t('specParking'), value: t('specParkingBays', { count: parkingSpaces }) })
  if (carpetArea) specs.push({ label: t('specUsableArea'), value: carpetArea })
  if (balconyArea) specs.push({ label: t('specBalcony'), value: balconyArea })

  const rooms: FactRow[] = []
  if (livingRooms) rooms.push({ label: t('roomLiving'), value: String(livingRooms) })
  if (diningRooms) rooms.push({ label: t('roomDining'), value: String(diningRooms) })
  if (kitchens) rooms.push({ label: t('roomKitchens'), value: String(kitchens) })
  if (maidRooms)
    rooms.push({ label: t('roomMaid'), value: p.maidBathrooms ? t('roomMaidEnSuite') : t('roomMaidYes') })
  if (studyRooms) rooms.push({ label: t('roomStudy'), value: t('roomStudyCount', { count: studyRooms }) })
  if (p.yearBuilt) rooms.push({ label: t('roomYearBuilt'), value: String(p.yearBuilt) })
  if (p.constructionStatus)
    rooms.push({
      label: t('roomConstructionStatus'),
      value: enumLabel(te, 'constructionStatus', p.constructionStatus),
    })

  const floorPlanItems: FloorPlanItem[] = floorPlans.map((plan: any) => ({
    id: plan.id,
    title: locText(plan.title, locale),
    imageUrl: plan.file?.url ?? null,
    isPdf:
      plan.file?.mimeType === 'application/pdf' || /\.pdf(\?|$)/i.test(plan.file?.url ?? ''),
    beds: typeof plan.bedrooms === 'number' ? plan.bedrooms : undefined,
    baths: typeof plan.bathrooms === 'number' ? plan.bathrooms : undefined,
    areaText: typeof plan.area === 'number' ? `${plan.area} ${areaUnit}` : undefined,
    floor: locText(plan.floor, locale) || undefined,
  }))

  const breadcrumbItems = [
    { label: t('breadcrumbHome'), href: '/' },
    { label: t('breadcrumbProperties'), href: '/properties' },
    ...(locationSlug ? [{ label: locationName, href: `/locations/${locationSlug}` }] : []),
    ...(projectSlug && projectName ? [{ label: projectName, href: `/projects/${projectSlug}` }] : []),
    { label: title },
  ]

  const shareUrl = `/properties/${slug}`

  const propertyRatingJsonLd = buildAggregateRatingJsonLd({
    schemaType: 'Residence',
    name: title,
    url: shareUrl,
    summary: p.ratingSummary,
  })

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 md:py-10 lg:px-8">
      {propertyRatingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // `\u003c` keeps a `</script>` sequence inside a CMS value from closing the tag.
            __html: JSON.stringify(propertyRatingJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}

      <Breadcrumbs items={breadcrumbItems} />

      <PropertyGallery media={galleryMedia} title={title} />

      <PropertyHeader
        purposeName={purposeName}
        verificationStatus={p.verificationStatus}
        listingCategory={p.listingCategory}
        reference={p.reference}
        title={title}
        locationName={locationName}
        locationSlug={locationSlug}
        projectName={projectName || undefined}
        projectSlug={projectSlug}
        developerName={developerName || undefined}
        developerSlug={developerSlug}
        addressLine={addressLine}
        priceType={p.priceType}
        priceLabel={priceLabel}
        pricePeriodLabel={pricePeriodLabel}
        originalPriceLabel={originalPriceLabel}
        pricePerSqmLabel={pricePerSqmLabel}
        propertyId={String(p.id)}
        shareUrl={shareUrl}
        shareTitle={title}
      />

      <PropertyStatStrip
        beds={beds}
        masterBeds={masterBeds}
        baths={baths}
        guestBaths={guestBaths}
        area={builtUpArea ?? mainArea}
        plotArea={plotArea}
        typeName={typeName}
        subtypeName={subtypeName}
        purposeName={purposeName}
      />

      <nav
        aria-label={t('properties')}
        className="flex items-center gap-6 overflow-x-auto border-b border-base-200 pb-3 text-sm font-medium text-base-content/70"
      >
        {(shortDescription || description) && (
          <a href="#overview" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navOverview')}
          </a>
        )}
        {(specs.length > 0 || rooms.length > 0) && (
          <a href="#specifications" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navSpecs')}
          </a>
        )}
        {floorPlanItems.length > 0 && (
          <a href="#floor-plans" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navFloorPlans')}
          </a>
        )}
        {showMortgageEstimator && (
          <a href="#calculator" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navCalculator')}
          </a>
        )}
        {(amenities.length > 0 || features.length > 0) && (
          <a href="#amenities" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navAmenities')}
          </a>
        )}
        {p.latitude && p.longitude && (
          <a href="#location" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
            {t('navLocation')}
          </a>
        )}
        <a href="#reviews" className="whitespace-nowrap shrink-0 transition-colors hover:text-primary">
          {t('navReviews')}
        </a>
      </nav>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-10 lg:col-span-8">
          {(shortDescription || description) && (
            <div id="overview" className="scroll-mt-24">
              <PropertyOverviewSection shortDescription={shortDescription} description={description} />
            </div>
          )}

          {(specs.length > 0 || rooms.length > 0) && (
            <div id="specifications" className="scroll-mt-24">
              <PropertyFactSheet specs={specs} rooms={rooms} />
            </div>
          )}

          {floorPlanItems.length > 0 && (
            <div id="floor-plans" className="scroll-mt-24">
              <FloorPlanList items={floorPlanItems} />
            </div>
          )}

          <MediaEmbedList
            virtualTours={virtualTours.map((vt: any) => ({ id: vt.id, tourUrl: vt.tourUrl }))}
            videos={videos.map((vid: any) => ({
              id: vid.id,
              videoUrl: vid.videoUrl,
              caption: locText(vid.caption, locale),
              provider: vid.provider,
            }))}
            title={title}
          />

          {showMortgageEstimator && <MortgageEstimator price={p.price} currency={p.currency} />}

          {(amenities.length > 0 || features.length > 0) && (
            <div id="amenities" className="scroll-mt-24">
              <AmenityFeatureBadges amenities={amenities} features={features} />
            </div>
          )}

          {p.latitude && p.longitude && (
            <div id="location" className="scroll-mt-24">
              <PropertyLocationSection
                locationName={locationName}
                addressLine={addressLine}
                landmark={landmark}
                lat={p.latitude}
                lng={p.longitude}
                mapSettings={mapSettings}
              />
            </div>
          )}

          <ListingDisclaimer updatedAt={p.updatedAt} />
        </div>

        <aside className="sticky top-24 flex flex-col gap-6 lg:col-span-4">
          <div id="booking-panel" className="scroll-mt-24 rounded-xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
            <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-4">
              <div className="flex flex-col border-b border-base-200 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  {p.purpose === 'rent' ? t('rentalRate') : t('priceHeading')}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-primary sm:text-3xl">{priceLabel}</span>
                  {pricePeriodLabel && (
                    <span className="text-xs font-semibold text-base-content/70">{pricePeriodLabel}</span>
                  )}
                </div>
                {pricePerSqmLabel && (
                  <span className="mt-0.5 text-xs font-medium text-base-content/60 tabular-nums">
                    {pricePerSqmLabel}
                  </span>
                )}
              </div>

              <PropertyActionTabs propertyId={String(p.id)} authenticated={Boolean(user)} />
            </div>
          </div>

          {assignedAgent && (
            <AssignedAgentCard
              agentName={agentName}
              agentPhone={agentPhone}
              agentEmail={agentEmail}
              title={title}
              reference={p.reference}
              agentAvatarUrl={assignedAgent?.avatar?.url ?? null}
              licenseNumber={assignedAgent?.licenseNumber ?? null}
              licenseExpiryDate={assignedAgent?.licenseExpiryDate ?? null}
            />
          )}

          {propertyDocuments.length > 0 && <PropertyDocumentList documents={propertyDocuments} />}

          {aiAvailable && (
            <ListingAssistant
              propertyContext={toListingAssistantContext(p, title)}
              propertyId={String(p.id)}
              authenticated={Boolean(user)}
            />
          )}

          {/* The global AI concierge is already rendered by the locale layout on
              every other route. Here it would float on top of this sticky
              sidebar (the one place a listing-scoped assistant exists), so the
              layout suppresses it on property detail pages via
              `isPropertyDetailRoute()` — see `[locale]/layout.tsx`. */}

          <ShareBox url={shareUrl} title={title} label={t('shareListing')} />
        </aside>
      </div>

      <div className="scroll-mt-24">
        <ReviewSection
          targetType="property"
          targetId={String(p.id)}
          summary={p.ratingSummary}
          authenticated={Boolean(user)}
        />
      </div>

      <MobileEnquiryBar
        priceLabel={priceLabel}
        pricePeriodLabel={pricePeriodLabel}
        reference={p.reference}
      />
    </article>
  )
}
