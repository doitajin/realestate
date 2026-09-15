import React from 'react'
import { getLocale, getTranslations } from 'next-intl/server'
import { formatPrice } from '@/lib/format'
import { locText } from '@/lib/i18n-text'
import { enumLabel } from '@/lib/enumLabels'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { Eyebrow } from '@/components/primitives/Eyebrow'
import { ShareBox } from '@/components/primitives/ShareBox'
import { PropertyGrid } from '@/components/primitives/PropertyGrid'
import { EmptyState } from '@/components/EmptyState'
import { ProjectGallery } from '@/components/ProjectGallery'
import { ProjectTimeline } from '@/components/ProjectTimeline'
import { ProjectEnquiryCard } from '@/components/ProjectEnquiryCard'
import { OffPlanDisclosure } from '@/components/project/OffPlanDisclosure'
import { ProjectMobileBar } from '@/components/ProjectMobileBar'
import { FloorPlanList, type FloorPlanItem } from '@/components/property/FloorPlanList'
import { MediaEmbedList } from '@/components/property/MediaEmbedList'
import { AmenityFeatureBadges, type BadgeItem, type HighlightItem } from '@/components/property/AmenityFeatureBadges'
import { PropertyLocationSection } from '@/components/property/PropertyLocationSection'
import { ProjectHeader } from '@/components/project/ProjectHeader'
import { ProjectStatStrip } from '@/components/project/ProjectStatStrip'
import { ProjectOverviewSection } from '@/components/project/ProjectOverviewSection'
import { ProjectSitePlanSection } from '@/components/project/ProjectSitePlanSection'
import { ProjectFactSheet } from '@/components/project/ProjectFactSheet'
import { ProjectDeveloperCard } from '@/components/project/ProjectDeveloperCard'
import { ReviewSection } from '@/components/reviews/ReviewSection'
import { buildAggregateRatingJsonLd } from '@/lib/reviewJsonLd'
import { searchProperties } from '@/services/property.service'
import type { MapSettings } from '@/lib/map/settings'
import type { PublicPropertyDTO } from '@/services/property.types'

export async function ProjectDetail({
  project,
  user,
  mapSettings,
  slug,
  payload,
}: {
  project: any
  user?: { role?: string } | null
  mapSettings: MapSettings
  slug: string
  payload: any
}) {
  const [t, te, locale] = await Promise.all([
    getTranslations('projects'),
    getTranslations('enums'),
    getLocale(),
  ])
  const p = project

  const name = locText(p.name, locale) || t('exclusiveDevelopment')
  const description = locText(p.description, locale)
  const shortDescription = locText(p.shortDescription, locale)
  const locationName = locText(p.location?.name, locale) || t('oman')
  const developerName = locText(p.developer?.name, locale)
  const developerSlug = p.developer?.slug
  const developerLogo = p.developer?.logo?.url
  const developerBio = locText(p.developer?.description, locale)
  const developerWebsite = p.developer?.website
  const developerPhone = p.developer?.phone
  const developerEmail = p.developer?.email
  const developerObj = typeof p.developer === 'object' && p.developer !== null ? p.developer : null
  const brochureUrl = p.brochure?.url
  const masterPlanUrl = p.masterPlan?.url
  const virtualTourUrl = p.virtualTourUrl
  const addressLine = locText(p.addressLine, locale)

  const { docs: properties } = await searchProperties(
    payload,
    { project: p.id, sort: 'newest', limit: 12 },
    locale,
  )

  const propertyDocs = (properties as PublicPropertyDTO[]) ?? []

  const prices = propertyDocs
    .map((pr) => (typeof pr.price === 'number' && pr.price > 0 ? pr.price : null))
    .filter((pr): pr is number => pr !== null)
  const calculatedMinPrice = prices.length > 0 ? Math.min(...prices) : null
  const startingPrice = p.startingPrice ?? calculatedMinPrice
  const startingPriceLabel = startingPrice
    ? formatPrice(startingPrice, p.currency ?? propertyDocs[0]?.currency)
    : null
  const priceRangeMaxLabel =
    typeof p.priceRangeMax === 'number' && p.priceRangeMax > 0 ? formatPrice(p.priceRangeMax, p.currency) : null

  const bedCounts = propertyDocs
    .map((pr) => (typeof pr.bedrooms === 'number' && pr.bedrooms > 0 ? pr.bedrooms : null))
    .filter((b): b is number => b !== null)
  const minBeds = bedCounts.length > 0 ? Math.min(...bedCounts) : null
  const maxBeds = bedCounts.length > 0 ? Math.max(...bedCounts) : null
  const bedRangeLabel =
    minBeds && maxBeds
      ? minBeds === maxBeds
        ? t('bedResidencesExact', { count: minBeds })
        : t('bedResidencesRange', { min: minBeds, max: maxBeds })
      : t('luxuryResidentialUnits')

  // Payload stores these as locale-independent slugs — never render them raw.
  const completionStatusLabel = enumLabel(
    te,
    'constructionStatus',
    p.completionStatus,
    t('underDevelopment'),
  )
  const projectTypeLabel = enumLabel(te, 'projectType', p.projectType) || null
  const ownershipTypeLabel = enumLabel(te, 'ownershipType', p.ownershipType || 'freehold')

  const ownershipLabels: Record<string, string> = {
    freehold: t('ownershipFreehold'),
    gcc_only: t('ownershipGccOnly'),
    citizen_only: t('ownershipCitizenOnly'),
    leasehold: t('ownershipLeasehold'),
  }
  const ownershipLabel = ownershipLabels[p.ownershipType] || t('ownershipFreehold')

  const amenitiesList = (Array.isArray(p.amenities) ? p.amenities : []) as BadgeItem[]
  const featuresList = (Array.isArray(p.features) ? p.features : []) as BadgeItem[]
  const customHighlights = (Array.isArray(p.customHighlights) ? p.customHighlights : []) as HighlightItem[]
  const floorPlansList = Array.isArray(p.floorPlans) ? p.floorPlans : []

  const floorPlanItems: FloorPlanItem[] = floorPlansList.map((plan: any) => ({
    id: plan.id,
    title: locText(plan.title, locale),
    imageUrl: plan.planImage?.url ?? null,
    isPdf:
      plan.planImage?.mimeType === 'application/pdf' || /\.pdf(\?|$)/i.test(plan.planImage?.url ?? ''),
    beds: typeof plan.bedrooms === 'number' ? plan.bedrooms : undefined,
    baths: typeof plan.bathrooms === 'number' ? plan.bathrooms : undefined,
    areaText: typeof plan.builtUpArea === 'number' ? `${plan.builtUpArea} m²` : undefined,
    floor: locText(plan.floor, locale) || undefined,
    priceLabel:
      typeof plan.startingPrice === 'number'
        ? formatPrice(plan.startingPrice, p.currency)
        : undefined,
  }))

  const unitCount = p.totalUnits
    ? `${p.totalUnits} ${t('units')}`
    : propertyDocs.length > 0
      ? `${propertyDocs.length} ${t('available')}`
      : t('vipRelease')

  const breadcrumbItems = [
    { label: t('breadcrumbHome'), href: '/' },
    { label: t('breadcrumbProjects'), href: '/projects' },
    ...(p.location?.slug ? [{ label: locationName, href: `/locations/${p.location.slug}` }] : []),
    { label: name },
  ]

  const shareUrl = `/projects/${slug}`

  const projectRatingJsonLd = buildAggregateRatingJsonLd({
    schemaType: 'Product',
    name,
    url: shareUrl,
    summary: p.ratingSummary,
  })

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 md:py-10 lg:px-8">
      {projectRatingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // `\u003c` keeps a `</script>` sequence inside a CMS value from closing the tag.
            __html: JSON.stringify(projectRatingJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}

      <Breadcrumbs items={breadcrumbItems} />

      <ProjectGallery
        heroImage={p.heroImage}
        gallery={p.gallery}
        title={name}
        locationName={locationName}
        completionStatus={completionStatusLabel}
        status={p.status}
        featured={p.featured}
      />

      <ProjectHeader
        name={name}
        locationName={locationName}
        locationSlug={p.location?.slug}
        developerName={developerName || undefined}
        reference={p.reference}
        expectedCompletionDate={p.expectedCompletionDate}
        startingPriceLabel={startingPriceLabel}
        priceRangeMaxLabel={priceRangeMaxLabel}
        brochureUrl={brochureUrl}
        shareUrl={shareUrl}
        shareTitle={name}
      />

      <ProjectStatStrip
        completionStatusLabel={completionStatusLabel}
        expectedCompletionDate={p.expectedCompletionDate}
        unitCount={unitCount}
        bedRangeLabel={bedRangeLabel}
        locationName={locationName}
        ownershipTypeLabel={ownershipTypeLabel}
        ownershipLabel={ownershipLabel}
      />

      {p.completionStatus === 'off_plan' && (
        <OffPlanDisclosure
          escrowBank={p.escrowBank}
          escrowAccountNumber={p.escrowAccountNumber}
          mohupRegistrationNumber={p.mohupRegistrationNumber}
          developerLicenseNumber={
            typeof p.developer === 'object' && p.developer !== null
              ? (p.developer as any).developerLicenseNumber
              : undefined
          }
        />
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-12 lg:col-span-8">
          <ProjectOverviewSection shortDescription={shortDescription} description={description} />

          <FloorPlanList items={floorPlanItems} />

          <AmenityFeatureBadges
            amenities={amenitiesList}
            features={featuresList}
            customHighlights={customHighlights}
            eyebrow={t('lifestyleEyebrow')}
            heading={t('lifestyleHeading')}
            combinedHeading={t('lifestyleCombinedHeading')}
          />

          {masterPlanUrl && <ProjectSitePlanSection masterPlanUrl={masterPlanUrl} name={name} />}

          {virtualTourUrl && (
            <MediaEmbedList
              virtualTours={[{ tourUrl: virtualTourUrl }]}
              videos={[]}
              title={name}
              eyebrow={t('virtualWalkthroughEyebrow')}
              heading={t('virtualWalkthroughHeading')}
            />
          )}

          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <Eyebrow>{t('developmentStatusEyebrow')}</Eyebrow>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                {t('constructionTimelineHeading')}
              </h2>
              <p className="text-sm text-base-content/70">{t('constructionTimelineBody')}</p>
            </div>

            <ProjectTimeline
              completionStatus={p.completionStatus}
              status={p.status}
              milestones={p.milestones}
              constructionProgress={p.constructionProgress}
              expectedCompletionDate={p.expectedCompletionDate}
            />
          </section>

          {p.latitude && p.longitude && (
            <PropertyLocationSection
              locationName={locationName}
              addressLine={addressLine}
              lat={p.latitude}
              lng={p.longitude}
              mapSettings={mapSettings}
              eyebrow={t('locationEyebrow')}
              heading={t('locationHeading')}
              description={t('locationDescription', { location: locationName })}
              zoom={p.mapZoom || 14}
            />
          )}

          <section className="flex flex-col gap-6 border-t border-base-200 pt-4">
            <div className="flex flex-col gap-1">
              <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="h-px w-6 bg-primary/60" />
                {t('inventoryEyebrow')}
              </span>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                {t('inventoryHeading', { name })}
              </h2>
              <p className="text-sm text-base-content/70">{t('inventoryBody')}</p>
            </div>

            <PropertyGrid
              properties={propertyDocs}
              empty={
                <EmptyState
                  title={t('noUnitsTitle')}
                  description={t('noUnitsDesc')}
                  icon={
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="m3 9 18 0" />
                      <path d="m9 21 0-12" />
                    </svg>
                  }
                />
              }
            />
          </section>
        </div>

        <aside className="sticky top-24 flex flex-col gap-6 lg:col-span-4">
          {developerName && (
            <ProjectDeveloperCard
              developerName={developerName}
              developerSlug={developerSlug}
              developerLogo={developerLogo}
              developerBio={developerBio}
              developerPhone={developerPhone}
              developerEmail={developerEmail}
              developerWebsite={developerWebsite}
              developerLicenseNumber={developerObj?.developerLicenseNumber}
              licenseExpiryDate={developerObj?.licenseExpiryDate}
            />
          )}

          <ProjectEnquiryCard
            projectId={String(p.id)}
            projectName={name}
            authenticated={Boolean(user)}
            brochureUrl={brochureUrl}
            developerPhone={developerPhone}
          />

          <ProjectFactSheet
            reference={p.reference}
            projectTypeLabel={projectTypeLabel}
            completionStatusLabel={completionStatusLabel}
            expectedCompletionDate={p.expectedCompletionDate}
            availableUnits={p.availableUnits}
            startingPriceLabel={startingPriceLabel}
            priceRangeMaxLabel={priceRangeMaxLabel}
            addressLine={addressLine}
          />

          <ShareBox url={shareUrl} title={name} label={t('shareLabel')} />
        </aside>
      </div>

      <ReviewSection
        targetType="project"
        targetId={String(p.id)}
        summary={p.ratingSummary}
        authenticated={Boolean(user)}
      />

      <ProjectMobileBar
        projectName={name}
        startingPriceLabel={startingPriceLabel ?? undefined}
        statusLabel={completionStatusLabel}
        developerPhone={developerPhone}
      />
    </article>
  )
}
