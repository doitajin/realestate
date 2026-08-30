import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import type { Metadata } from 'next'
import { authenticate } from '@/lib/auth'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'
import { PropertyCard } from '@/components/PropertyCard'
import { EmptyState } from '@/components/EmptyState'
import { ShareButtons } from '@/components/ShareButtons'
import { ProjectGallery } from '@/components/ProjectGallery'
import { ProjectTimeline } from '@/components/ProjectTimeline'
import { ProjectEnquiryCard } from '@/components/ProjectEnquiryCard'
import { ProjectMobileBar } from '@/components/ProjectMobileBar'
import { MapView } from '@/components/map/MapView'
import { getMapSettings } from '@/lib/map/settings'
import { searchProperties } from '@/services/property.service'
import { buildPageMetadata } from '@/lib/siteSettings'
import {
  FaLocationDot,
  FaBuilding,
  FaShieldHalved,
  FaCompass,
  FaLayerGroup,
  FaFilePdf,
  FaBed,
  FaBath,
  FaRulerCombined,
  FaPhone,
  FaEnvelope,
  FaGlobe,
  FaMapLocationDot,
  FaStar,
} from 'react-icons/fa6'
import { Icon } from '@/components/Icon'

export const dynamic = 'force-dynamic'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    return typeof en === 'string' ? en : ''
  }
  return ''
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const project = docs[0]
  if (!project) return buildPageMetadata({ title: 'Project not found' })
  const name = locText((project as any).name) || 'Project'
  return buildPageMetadata({
    title: name,
    description: locText((project as any).description)?.slice(0, 160) || undefined,
    path: `/projects/${slug}`,
  })
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()

  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug }, status: { equals: 'active' } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })
  const project = docs[0] as any
  if (!project) notFound()

  const mapSettings = await getMapSettings()

  const name = locText(project.name) || 'Exclusive Development'
  const description = locText(project.description)
  const shortDescription = locText(project.shortDescription)
  const locationName = locText(project.location?.name) || 'Oman'
  const developerName =
    project.developer && typeof project.developer.name === 'string'
      ? project.developer.name
      : (project.developer?.name as any)?.en ?? ''
  const developerSlug = project.developer?.slug
  const developerLogo = project.developer?.logo?.url
  const developerBio = locText(project.developer?.description)
  const developerWebsite = project.developer?.website
  const developerPhone = project.developer?.phone
  const developerEmail = project.developer?.email
  const brochureUrl = project.brochure?.url
  const masterPlanUrl = project.masterPlan?.url
  const virtualTourUrl = project.virtualTourUrl
  const addressLine = locText(project.addressLine)

  // Query units / properties belonging to this project
  const { docs: properties } = await searchProperties(
    payload,
    { project: project.id, sort: 'newest', limit: 12 },
    'en',
  ).catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 1, page: 1, limit: 12 }))

  // Calculate pricing
  const prices = properties
    .map((p) => (typeof p.price === 'number' && p.price > 0 ? p.price : null))
    .filter((p): p is number => p !== null)
  const calculatedMinPrice = prices.length > 0 ? Math.min(...prices) : null
  const startingPrice = project.startingPrice ?? calculatedMinPrice
  const startingPriceLabel = startingPrice
    ? formatPrice(startingPrice, project.currency ?? properties[0]?.currency)
    : null
  const priceRangeMaxLabel =
    typeof project.priceRangeMax === 'number' && project.priceRangeMax > 0
      ? formatPrice(project.priceRangeMax, project.currency)
      : null

  const bedCounts = properties
    .map((p) => (typeof p.bedrooms === 'number' && p.bedrooms > 0 ? p.bedrooms : null))
    .filter((b): b is number => b !== null)
  const minBeds = bedCounts.length > 0 ? Math.min(...bedCounts) : null
  const maxBeds = bedCounts.length > 0 ? Math.max(...bedCounts) : null
  const bedRangeLabel =
    minBeds && maxBeds
      ? minBeds === maxBeds
        ? `${minBeds} Bed Residences`
        : `${minBeds} to ${maxBeds} Bed Residences`
      : 'Luxury Residential Units'

  const completionStatusLabel = project.completionStatus
    ? project.completionStatus.replace(/_/g, ' ')
    : 'Under Development'

  const ownershipLabels: Record<string, string> = {
    freehold: 'Freehold (All Nationalities)',
    gcc_only: 'GCC Nationals Only',
    citizen_only: 'Omani Citizens Only',
    leasehold: 'Leasehold (Usufruct)',
  }
  const ownershipLabel = ownershipLabels[project.ownershipType] || 'Freehold Ownership'

  const amenitiesList = Array.isArray(project.amenities) ? project.amenities : []
  const featuresList = Array.isArray(project.features) ? project.features : []
  const customHighlights = Array.isArray(project.customHighlights) ? project.customHighlights : []
  const floorPlansList = Array.isArray(project.floorPlans) ? project.floorPlans : []

  return (
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 flex flex-col gap-8">
      {/* 1. Breadcrumbs Navigation */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumbs">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li>
            <Link href="/projects" className="hover:text-primary transition-colors">
              Projects
            </Link>
          </li>
          {project.location?.slug && (
            <li>
              <Link href={`/locations/${project.location.slug}`} className="hover:text-primary transition-colors">
                {locationName}
              </Link>
            </li>
          )}
          <li className="font-semibold text-base-content">{name}</li>
        </ul>
      </nav>

      {/* 2. Hero Visual Gallery Showcase */}
      <ProjectGallery
        heroImage={project.heroImage}
        gallery={project.gallery}
        title={name}
        locationName={locationName}
        completionStatus={completionStatusLabel}
        status={project.status}
        featured={project.featured}
      />

      {/* 3. Project Header & Fast Insight Bar */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-base-200">
        <div className="flex flex-col gap-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Master Development</span>
            {project.reference && (
              <span className="badge badge-sm badge-ghost font-mono text-[11px] text-base-content/60">
                Ref: {project.reference}
              </span>
            )}
            {project.expectedCompletionDate && (
              <span className="badge badge-sm badge-outline text-[11px] font-semibold text-primary">
                Handover: {project.expectedCompletionDate}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight leading-tight">
            {name}
          </h1>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm text-base-content/70">
              <FaLocationDot className="text-primary flex-shrink-0" />
              {project.location?.slug ? (
                <Link
                  href={`/locations/${project.location.slug}`}
                  className="hover:text-primary font-medium underline underline-offset-4 decoration-base-300"
                >
                  {locationName}
                </Link>
              ) : (
                <span>{locationName}</span>
              )}
              {developerName && (
                <>
                  <span className="text-base-300">•</span>
                  <span>By {developerName}</span>
                </>
              )}
            </div>
            {addressLine && (
              <p className="text-xs text-base-content/50 pl-5">{addressLine}</p>
            )}
          </div>
        </div>

        {/* Quick Pricing / Inquire Top Card */}
        <div className="flex flex-col items-start md:items-end gap-2 flex-shrink-0">
          {startingPriceLabel && (
            <div className="flex flex-col md:items-end">
              <span className="text-xs uppercase tracking-wider font-semibold text-base-content/60">
                {priceRangeMaxLabel ? 'Price Range' : 'Starting Price'}
              </span>
              <span className="text-2xl sm:text-3xl font-display font-bold text-primary">
                {startingPriceLabel}
                {priceRangeMaxLabel && (
                  <span className="text-base-content/50 text-lg font-semibold">
                    {' '}–{' '}{priceRangeMaxLabel}
                  </span>
                )}
              </span>
            </div>
          )}
          <div className="flex items-center gap-2">
            {brochureUrl && (
              <a
                href={brochureUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-outline rounded-xl text-xs font-semibold gap-1.5"
              >
                <FaFilePdf className="text-error text-sm" />
                <span>Download Brochure</span>
              </a>
            )}
            <ShareButtons url={`/projects/${slug}`} title={name} />
          </div>
        </div>
      </header>

      {/* 4. Key Stats Strip (daisyUI Stats) */}
      <section aria-label="Project Quick Metrics" className="w-full">
        <div className="stats stats-vertical sm:stats-horizontal shadow-soft bg-base-100 border border-base-200 w-full rounded-2xl">
          <div className="stat px-6 py-4">
            <div className="stat-figure text-primary">
              <FaBuilding className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Development Phase
            </div>
            <div className="stat-value text-xl font-display capitalize text-base-content">
              {completionStatusLabel}
            </div>
            <div className="stat-desc text-xs text-base-content/60 font-medium">
              {project.expectedCompletionDate ? `Est. ${project.expectedCompletionDate}` : 'Verified Masterplan'}
            </div>
          </div>

          <div className="stat px-6 py-4">
            <div className="stat-figure text-primary">
              <FaLayerGroup className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Unit Collection
            </div>
            <div className="stat-value text-xl font-display text-base-content">
              {project.totalUnits
                ? `${project.totalUnits} Units`
                : properties.length > 0
                  ? `${properties.length} Available`
                  : 'VIP Release'}
            </div>
            <div className="stat-desc text-xs text-base-content/60 font-medium">{bedRangeLabel}</div>
          </div>

          <div className="stat px-6 py-4">
            <div className="stat-figure text-primary">
              <FaCompass className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Prime Location
            </div>
            <div className="stat-value text-xl font-display text-base-content">{locationName}</div>
            <div className="stat-desc text-xs text-base-content/60 font-medium">Sultanate of Oman</div>
          </div>

          <div className="stat px-6 py-4">
            <div className="stat-figure text-primary">
              <FaShieldHalved className="text-2xl opacity-80" />
            </div>
            <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
              Ownership
            </div>
            <div className="stat-value text-xl font-display text-base-content capitalize">
              {project.ownershipType ? project.ownershipType.replace(/_/g, ' ') : 'Freehold'}
            </div>
            <div className="stat-desc text-xs text-base-content/60 font-medium">{ownershipLabel}</div>
          </div>
        </div>
      </section>

      {/* 5. Main Content Grid (8 cols Main, 4 cols Sticky Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Main Content Area */}
        <div className="lg:col-span-8 flex flex-col gap-12">
          {/* Architectural Overview */}
          {(description || shortDescription) && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Vision &amp; Concept</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Architectural Masterpiece
                </h2>
              </div>
              {shortDescription && (
                <p className="text-lg font-medium text-base-content leading-relaxed">
                  {shortDescription}
                </p>
              )}
              {description && (
                <div className="prose prose-base max-w-none text-base-content/80 leading-relaxed whitespace-pre-line text-justify">
                  {description}
                </div>
              )}
            </section>
          )}

          {/* Unit Floor Plans Section (if floor plans exist in CMS) */}
          {floorPlansList.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Floor Plans &amp; Layouts</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Architectural Unit Blueprints
                </h2>
                <p className="text-sm text-base-content/70">
                  Detailed spatial specifications, room configurations, and dimension layouts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {floorPlansList.map((plan: any, idx: number) => {
                  const planImg = plan.planImage?.url
                  const isPdf =
                    plan.planImage?.mimeType === 'application/pdf' ||
                    /\.pdf(\?|$)/i.test(planImg ?? '')
                  return (
                    <div
                      key={plan.id ?? idx}
                      className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft flex flex-col"
                    >
                      <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-4 border border-base-200 flex-1 justify-between">
                        {planImg ? (
                          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-base-200 border border-base-200 flex items-center justify-center p-2">
                            {isPdf ? (
                              <iframe
                                src={planImg}
                                title={plan.title}
                                className="w-full h-full border-0"
                              />
                            ) : (
                              <img
                                src={planImg}
                                alt={plan.title}
                                className="w-full h-full object-contain"
                                loading="lazy"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="aspect-[4/3] w-full rounded-2xl bg-base-200/60 border border-base-200 flex flex-col items-center justify-center text-base-content/50 gap-2">
                            <FaRulerCombined className="text-3xl opacity-60" />
                            <span className="text-xs font-semibold">Layout Blueprint</span>
                          </div>
                        )}

                        <div className="flex flex-col gap-2">
                          <h3 className="font-bold text-base font-display text-base-content">
                            {plan.title}
                          </h3>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-base-content/70 font-medium">
                            {typeof plan.bedrooms === 'number' && (
                              <span className="flex items-center gap-1.5">
                                <FaBed className="text-primary" /> {plan.bedrooms} Beds
                              </span>
                            )}
                            {typeof plan.bathrooms === 'number' && (
                              <span className="flex items-center gap-1.5">
                                <FaBath className="text-primary" /> {plan.bathrooms} Baths
                              </span>
                            )}
                            {typeof plan.builtUpArea === 'number' && (
                              <span className="flex items-center gap-1.5">
                                <FaRulerCombined className="text-primary" /> {plan.builtUpArea} m²
                              </span>
                            )}
                          </div>
                        </div>

                        {typeof plan.startingPrice === 'number' && (
                          <div className="pt-3 border-t border-base-200 flex justify-between items-center text-xs">
                            <span className="text-base-content/60">Starting From</span>
                            <span className="font-bold font-display text-primary text-sm">
                              {formatPrice(plan.startingPrice, project.currency)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Master Community Highlights & Amenities (100% Data-Driven) */}
          {(customHighlights.length > 0 || amenitiesList.length > 0 || featuresList.length > 0) && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Lifestyle &amp; Amenities</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Community Features &amp; Specifications
                </h2>
                <p className="text-sm text-base-content/70">
                  Curated lifestyle amenities and master development specifications.
                </p>
              </div>

              {/* Dynamic Highlights from CMS */}
              {customHighlights.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {customHighlights.map((highlight: any, i: number) => (
                    <div
                      key={highlight.id ?? i}
                      className="p-4 rounded-2xl bg-base-100 border border-base-200 flex items-start gap-3.5 shadow-xs hover:border-primary/40 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                        <Icon name={highlight.icon} className="text-xl" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm font-display text-base-content">
                          {highlight.title}
                        </h3>
                        {highlight.description && (
                          <p className="text-xs text-base-content/70 mt-0.5 leading-relaxed">
                            {highlight.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Amenities & Features Badges from CMS */}
              {(amenitiesList.length > 0 || featuresList.length > 0) && (
                <div className="flex flex-col gap-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
                    Included Amenities &amp; Master Features
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {amenitiesList.map((a: any) => (
                      <span
                        key={`amenity-${a.id}`}
                        className="badge badge-lg bg-base-100 border-base-200 text-xs font-semibold py-3 px-3.5 gap-1.5 shadow-2xs"
                      >
                        {a.icon ? (
                          <Icon name={a.icon} className="text-[12px] text-primary" />
                        ) : (
                          <span className="text-primary">✓</span>
                        )}
                        <span>{locText(a.name) || a.name}</span>
                      </span>
                    ))}
                    {featuresList.map((f: any) => (
                      <span
                        key={`feature-${f.id}`}
                        className="badge badge-lg bg-primary/5 border-primary/20 text-xs font-semibold py-3 px-3.5 gap-1.5 shadow-2xs text-primary"
                      >
                        {f.icon ? (
                          <Icon name={f.icon} className="text-[10px]" />
                        ) : (
                          <FaStar className="text-[10px]" />
                        )}
                        <span>{locText(f.name) || f.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Master Site Plan (if uploaded in CMS) */}
          {masterPlanUrl && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Master Layout</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Master Site Plan
                </h2>
              </div>
              <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft overflow-hidden">
                <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-2 border border-base-200">
                  <a href={masterPlanUrl} target="_blank" rel="noreferrer" className="block relative group">
                    <img
                      src={masterPlanUrl}
                      alt={`${name} Master Plan`}
                      className="w-full h-auto rounded-xl object-contain max-h-[500px]"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center text-white font-semibold text-sm gap-2">
                      <FaMapLocationDot /> Click to View Full Resolution Site Plan
                    </div>
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* Virtual Tour (if configured in CMS) */}
          {virtualTourUrl && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Immersive Experience</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  360° Virtual Walkthrough
                </h2>
              </div>
              <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft overflow-hidden">
                <div className="rounded-[calc(1.5rem-0.375rem)] overflow-hidden aspect-[16/9] w-full bg-black">
                  <iframe
                    src={virtualTourUrl}
                    title={`${name} 360 Virtual Tour`}
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                </div>
              </div>
            </section>
          )}

          {/* Construction Progress & Milestones */}
          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Development Status</span>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                Construction Timeline &amp; Progress
              </h2>
              <p className="text-sm text-base-content/70">
                Track engineering milestones from ground breaking to scheduled key handover.
              </p>
            </div>

            <ProjectTimeline
              completionStatus={project.completionStatus}
              status={project.status}
              milestones={project.milestones}
              constructionProgress={project.constructionProgress}
              expectedCompletionDate={project.expectedCompletionDate}
            />
          </section>

          {/* Interactive Map & Neighborhood Section */}
          {project.latitude && project.longitude && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Location &amp; Connectivity</span>
                  <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                    Masterplan Coordinates
                  </h2>
                  <p className="text-sm text-base-content/70">
                    Situated in the heart of {locationName}, offering seamless arterial highway connectivity.
                  </p>
                  {addressLine && (
                    <p className="flex items-center gap-1.5 text-xs text-base-content/50 mt-1">
                      <FaLocationDot className="text-primary/60 flex-shrink-0" />
                      {addressLine}
                    </p>
                  )}
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${project.latitude},${project.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm rounded-xl gap-1.5 self-start sm:self-auto text-xs font-semibold"
                >
                  <span>Open in Google Maps</span>
                  <span>↗</span>
                </a>
              </div>

              <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft overflow-hidden">
                <div className="rounded-[calc(1.5rem-0.375rem)] overflow-hidden">
                  <MapView
                    lat={Number(project.latitude)}
                    lng={Number(project.longitude)}
                    zoom={project.mapZoom || 14}
                    height={360}
                    provider={mapSettings.provider}
                    googleMapsApiKey={mapSettings.googleMapsApiKey}
                    maplibreStyleUrl={mapSettings.maplibreStyleUrl}
                  />
                </div>
              </div>
            </section>
          )}

          {/* Available Units & Properties in this Project */}
          <section className="flex flex-col gap-6 pt-4 border-t border-base-200">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-px w-6 bg-primary/60" />Inventory Collection</span>
                <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                  Available Residences in {name}
                </h2>
                <p className="text-sm text-base-content/70">
                  Select your preferred floor plan, orientation, and unit configuration.
                </p>
              </div>
              {properties.length > 0 && (
                <Link
                  href={`/properties/search?project=${project.id}`}
                  className="btn btn-ghost btn-sm rounded-xl text-primary font-semibold self-start sm:self-auto"
                >
                  View all listings ({properties.length}) ↗
                </Link>
              )}
            </div>

            {properties.length === 0 ? (
              <EmptyState
                title="VIP Release Coming Soon"
                description="Specific unit inventory is currently in allocation. Inquire directly to receive off-market unit releases and pre-launch prices."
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
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {properties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Sidebar Area */}
        <aside className="lg:col-span-4 flex flex-col gap-6 sticky top-24">
          {/* Developer Card */}
          {developerName && (
            <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
              <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-4 border border-base-200">
                <div className="flex items-center gap-3.5">
                  {developerLogo ? (
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-base-200 border border-base-300 flex items-center justify-center p-1 flex-shrink-0">
                      <img
                        src={developerLogo}
                        alt={developerName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary font-display font-bold text-xl flex items-center justify-center flex-shrink-0">
                      {developerName.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Master Developer
                    </span>
                    {developerSlug ? (
                      <Link
                        href={`/developers/${developerSlug}`}
                        className="text-base font-bold font-display text-base-content hover:text-primary transition-colors truncate"
                      >
                        {developerName}
                      </Link>
                    ) : (
                      <h3 className="text-base font-bold font-display text-base-content truncate">
                        {developerName}
                      </h3>
                    )}
                    <span className="text-xs text-base-content/60">Verified Developer Partner</span>
                  </div>
                </div>

                {developerBio && (
                  <p className="text-xs text-base-content/70 line-clamp-3 leading-relaxed">
                    {developerBio}
                  </p>
                )}

                <div className="flex flex-col gap-2 pt-2 border-t border-base-200 text-xs">
                  {developerPhone && (
                    <a
                      href={`tel:${developerPhone}`}
                      className="flex items-center gap-2 text-base-content/80 hover:text-primary transition-colors"
                    >
                      <FaPhone className="text-primary text-xs" />
                      <span>{developerPhone}</span>
                    </a>
                  )}
                  {developerEmail && (
                    <a
                      href={`mailto:${developerEmail}`}
                      className="flex items-center gap-2 text-base-content/80 hover:text-primary transition-colors"
                    >
                      <FaEnvelope className="text-primary text-xs" />
                      <span>{developerEmail}</span>
                    </a>
                  )}
                  {developerWebsite && (
                    <a
                      href={developerWebsite.startsWith('http') ? developerWebsite : `https://${developerWebsite}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-base-content/80 hover:text-primary transition-colors"
                    >
                      <FaGlobe className="text-primary text-xs" />
                      <span>Visit Developer Website ↗</span>
                    </a>
                  )}
                </div>

                {developerSlug && (
                  <Link
                    href={`/developers/${developerSlug}`}
                    className="btn btn-outline btn-sm rounded-xl w-full text-xs font-semibold mt-1"
                  >
                    View Developer Portfolio
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Project Enquiry & VIP Booking Card */}
          <ProjectEnquiryCard
            projectId={String(project.id)}
            projectName={name}
            authenticated={Boolean(user)}
            brochureUrl={brochureUrl}
            developerPhone={developerPhone}
          />

          {/* Project Quick Fact Sheet */}
          <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
            <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-3 border border-base-200">
              <h3 className="font-bold text-sm font-display text-base-content pb-2 border-b border-base-200">
                Project Summary
              </h3>

              <div className="flex justify-between items-center text-xs py-1">
                <span className="text-base-content/60">Reference Code</span>
                <span className="font-mono font-bold text-base-content">{project.reference || 'PRJ-N/A'}</span>
              </div>

              <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                <span className="text-base-content/60">Project Type</span>
                <span className="font-semibold capitalize text-base-content">
                  {project.projectType ? project.projectType.replace(/_/g, ' ') : 'Residential'}
                </span>
              </div>

              <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                <span className="text-base-content/60">Completion Status</span>
                <span className="badge-sm badge-primary badge-outline font-semibold">
                  {completionStatusLabel}
                </span>
              </div>

              {project.expectedCompletionDate && (
                <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                  <span className="text-base-content/60">Target Handover</span>
                  <span className="font-semibold text-base-content">{project.expectedCompletionDate}</span>
                </div>
              )}

              {project.availableUnits && (
                <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                  <span className="text-base-content/60">Available Inventory</span>
                  <span className="font-bold text-primary">{project.availableUnits} Units</span>
                </div>
              )}

              {priceRangeMaxLabel && startingPriceLabel && (
                <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                  <span className="text-base-content/60">Price Range</span>
                  <span className="font-semibold text-base-content">
                    {startingPriceLabel} – {priceRangeMaxLabel}
                  </span>
                </div>
              )}

              {addressLine && (
                <div className="flex justify-between items-start text-xs py-1 border-t border-base-200/60 gap-2">
                  <span className="text-base-content/60 flex-shrink-0">Address</span>
                  <span className="font-semibold text-base-content text-right">{addressLine}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-xs py-1 border-t border-base-200/60">
                <span className="text-base-content/60">Ownership</span>
                <span className="font-semibold text-base-content">{ownershipLabel}</span>
              </div>
            </div>
          </div>

          {/* Social Share Box */}
          <div className="p-4 rounded-2xl bg-base-100 border border-base-200 flex items-center justify-between shadow-xs">
            <span className="text-xs font-semibold text-base-content/70">Share Development:</span>
            <ShareButtons url={`/projects/${slug}`} title={name} />
          </div>
        </aside>
      </div>

      {/* 6. Sticky Mobile Action Bar */}
      <ProjectMobileBar
        projectName={name}
        startingPriceLabel={startingPriceLabel ?? undefined}
        statusLabel={completionStatusLabel}
        developerPhone={developerPhone}
      />
    </article>
  )
}