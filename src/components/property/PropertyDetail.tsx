import React from 'react'
import { formatPrice } from '@/lib/format'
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
import { ListingDisclaimer } from '@/components/property/ListingDisclaimer'
import { ReviewSection } from '@/components/reviews/ReviewSection'
import { buildAggregateRatingJsonLd } from '@/lib/reviewJsonLd'
import type { MapSettings } from '@/lib/map/settings'
import { canReadDocument } from '@/lib/documentAccess'
import { toListingAssistantContext, type toPublicProperty } from '@/lib/publicDto'
import { getAISettings, isAIConfigured } from '@/lib/ai/config'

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
  const p = property

  const title = locText(p.title) || 'Exclusive Listing'
  const aiSettings = await getAISettings()
  const aiAvailable = isAIConfigured(aiSettings)
  const description = locText(p.description)
  const shortDescription = locText(p.shortDescription)
  const locationName = locText(p.location?.name) || 'Oman'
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
          ? { ...pm.media, alt: pm.altText || pm.caption }
          : pm.media,
      )
      .filter(Boolean)
    : []

  const priceLabel = formatPrice(p.price, p.currency)
  const pricePeriodLabel =
    p.purpose === 'rent' || p.purpose === 'lease'
      ? p.pricePeriod === 'monthly'
        ? '/ month'
        : p.pricePeriod === 'yearly'
          ? '/ year'
          : p.pricePeriod && p.pricePeriod !== 'total'
            ? `/ ${p.pricePeriod.replace(/_/g, ' ')}`
            : ''
      : null
  const originalPriceLabel =
    typeof p.originalPrice === 'number' && p.originalPrice > p.price
      ? formatPrice(p.originalPrice, p.currency)
      : null

  const addr = p.address || {}
  const addressLine = locText(addr.addressLine)
  const landmark = addr.landmark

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

  const typeName = locText(p.propertyType?.name) || p.propertyType?.name || null
  const subtypeName = locText(p.propertySubtype?.name) || p.propertySubtype?.name || null
  const purposeName = p.purpose === 'sale' ? 'For Sale' : p.purpose === 'rent' ? 'For Rent' : 'For Lease'

  const furnishingLabel =
    p.furnishing === 'fully_furnished'
      ? 'Fully Furnished'
      : p.furnishing === 'semi_furnished'
        ? 'Semi-Furnished'
        : p.furnishing === 'unfurnished'
          ? 'Unfurnished'
          : null

  const viewsList = Array.isArray(p.viewType)
    ? p.viewType.map((v: string) => v.replace(/_/g, ' ')).filter(Boolean)
    : []
  const orientationLabel = p.orientation ? p.orientation.replace(/_/g, ' ') : null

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
        title: locText(doc.documentType?.name) || 'Property Document',
        url: doc.file.url,
      }))
    : []

  const projectObj = typeof p.project === 'object' && p.project !== null ? p.project : null
  const projectName = locText(projectObj?.name)
  const projectSlug = projectObj?.slug
  const developerObj = typeof p.developer === 'object' && p.developer !== null ? p.developer : null
  const developerName = locText(developerObj?.name)
  const developerSlug = developerObj?.slug

  const assignedAgent = p.assignedAgent
  const agentName = locText(assignedAgent?.name) || 'Property Specialist'
  const agentPhone = assignedAgent?.phone

  const specs: FactRow[] = []
  if (furnishingLabel) specs.push({ label: 'Furnishing', value: furnishingLabel })
  if (typeof p.floorNumberLevel === 'number') {
    specs.push({
      label: 'Floor Level',
      value: `${p.floorNumberLevel === 0 ? 'Ground Floor' : `Floor ${p.floorNumberLevel}`}${p.totalFloors ? ` of ${p.totalFloors}` : ''}`,
    })
  }
  if (orientationLabel) specs.push({ label: 'Orientation', value: orientationLabel })
  if (viewsList.length > 0) specs.push({ label: 'View', value: viewsList.join(', ') })
  if (parkingSpaces) specs.push({ label: 'Parking', value: `${parkingSpaces} Dedicated Bays` })
  if (carpetArea) specs.push({ label: 'Usable Floor Area', value: carpetArea })
  if (balconyArea) specs.push({ label: 'Balcony Space', value: balconyArea })

  const rooms: FactRow[] = []
  if (livingRooms) rooms.push({ label: 'Living Rooms', value: String(livingRooms) })
  if (diningRooms) rooms.push({ label: 'Dining Rooms', value: String(diningRooms) })
  if (kitchens) rooms.push({ label: 'Kitchens', value: String(kitchens) })
  if (maidRooms)
    rooms.push({ label: "Maid's Room", value: `Yes ${p.maidBathrooms ? '(En-Suite)' : ''}` })
  if (studyRooms) rooms.push({ label: 'Home Study / Office', value: `${studyRooms} Room` })
  if (p.yearBuilt) rooms.push({ label: 'Year Built', value: String(p.yearBuilt) })
  if (p.constructionStatus)
    rooms.push({ label: 'Construction Status', value: p.constructionStatus.replace(/_/g, ' ') })

  const floorPlanItems: FloorPlanItem[] = floorPlans.map((plan: any) => ({
    id: plan.id,
    title: plan.title,
    imageUrl: plan.file?.url ?? null,
    isPdf:
      plan.file?.mimeType === 'application/pdf' || /\.pdf(\?|$)/i.test(plan.file?.url ?? ''),
    beds: typeof plan.bedrooms === 'number' ? plan.bedrooms : undefined,
    baths: typeof plan.bathrooms === 'number' ? plan.bathrooms : undefined,
    areaText: typeof plan.area === 'number' ? `${plan.area} ${areaUnit}` : undefined,
    floor: plan.floor,
  }))

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Properties', href: '/properties' },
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

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-10 lg:col-span-8">
          <PropertyOverviewSection shortDescription={shortDescription} description={description} />

          <PropertyFactSheet specs={specs} rooms={rooms} />

          <FloorPlanList items={floorPlanItems} />

          <MediaEmbedList
            virtualTours={virtualTours.map((vt: any) => ({ id: vt.id, tourUrl: vt.tourUrl }))}
            videos={videos.map((vid: any) => ({
              id: vid.id,
              videoUrl: vid.videoUrl,
              caption: vid.caption,
              provider: vid.provider,
            }))}
            title={title}
          />

          <AmenityFeatureBadges amenities={amenities} features={features} />

          {p.latitude && p.longitude && (
            <PropertyLocationSection
              locationName={locationName}
              addressLine={addressLine}
              landmark={landmark}
              lat={p.latitude}
              lng={p.longitude}
              mapSettings={mapSettings}
            />
          )}

          <ListingDisclaimer updatedAt={p.updatedAt} />
        </div>

        <aside className="sticky top-24 flex flex-col gap-6 lg:col-span-4">
          <div className="rounded-3xl bg-base-200/80 p-1.5 shadow-soft ring-1 ring-base-content/5">
            <div className="flex flex-col gap-4 rounded-[calc(1.5rem-0.375rem)] border border-base-200 bg-base-100 p-4">
              <div className="flex flex-col border-b border-base-200 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  {p.purpose === 'rent' ? 'Rental Rate' : 'Price'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-primary sm:text-3xl">{priceLabel}</span>
                  {pricePeriodLabel && (
                    <span className="text-xs font-semibold text-base-content/70">{pricePeriodLabel}</span>
                  )}
                </div>
              </div>

              <PropertyActionTabs propertyId={String(p.id)} authenticated={Boolean(user)} />
            </div>
          </div>

          {assignedAgent && (
            <AssignedAgentCard
              agentName={agentName}
              agentPhone={agentPhone}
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

          <ShareBox url={shareUrl} title={title} />
        </aside>
      </div>

      <ReviewSection
        targetType="property"
        targetId={String(p.id)}
        summary={p.ratingSummary}
        authenticated={Boolean(user)}
      />

      <MobileEnquiryBar priceLabel={priceLabel} pricePeriodLabel={pricePeriodLabel} />
    </article>
  )
}
