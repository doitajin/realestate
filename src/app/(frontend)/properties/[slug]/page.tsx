import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import type { Metadata } from 'next'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ShareButtons } from '@/components/ShareButtons'
import { PropertyGallery } from '@/components/PropertyGallery'
import { PropertyActionTabs } from '@/components/PropertyActionTabs'
import { ListingAssistant } from '@/components/ListingAssistant'
import { MapView } from '@/components/map/MapView'
import { getMapSettings } from '@/lib/map/settings'
import { MobileEnquiryBar } from '@/components/MobileEnquiryBar'
import { buildPageMetadata } from '@/lib/siteSettings'
import {
  FaBed,
  FaBath,
  FaRulerCombined,
  FaBuilding,
  FaCar,
  FaLocationDot,
  FaShieldHalved,
  FaFilePdf,
  FaVrCardboard,
  FaVideo,
  FaLayerGroup,
  FaCompass,
  FaEye,
  FaCouch,
  FaCalendarCheck,
  FaArrowUpRightFromSquare,
  FaStar,
  FaCheck,
  FaPhone,
  FaTree,
  FaWater,
  FaCity,
  FaRoad,
  FaLandmark,
} from 'react-icons/fa6'
import { Icon } from '@/components/Icon'
import type { ReactElement } from 'react'

export const dynamic = 'force-dynamic'

function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const en = (value as Record<string, unknown>).en
    if (typeof en === 'string') return en
    if ('root' in (value as any)) {
      try {
        const extractText = (node: any): string => {
          if (!node) return ''
          if (node.text) return node.text
          if (Array.isArray(node.children)) {
            return node.children.map(extractText).join(node.type === 'paragraph' ? '\n' : '')
          }
          return ''
        }
        return extractText((value as any).root)
      } catch {
        return ''
      }
    }
  }
  return ''
}

function getEmbedVideoUrl(url: string, provider?: string): string | null {
  if (!url) return null
  if (url.includes('youtube.com/watch?v=')) {
    const id = url.split('v=')[1]?.split('&')[0]
    return id ? `https://www.youtube.com/embed/${id}` : null
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split('?')[0]
    return id ? `https://www.youtube.com/embed/${id}` : null
  }
  if (url.includes('vimeo.com/')) {
    const id = url.split('vimeo.com/')[1]?.split('?')[0]
    return id ? `https://player.vimeo.com/video/${id}` : null
  }
  return url
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
      <span className="h-px w-6 bg-primary/55" />
      {children}
    </span>
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    locale: 'en',
  })
  const prop = docs[0]
  if (!prop) return buildPageMetadata({ title: 'Property not found' })
  const title = locText((prop as any).title) || 'Exclusive Property'
  const desc = locText((prop as any).shortDescription) || locText((prop as any).description)
  return buildPageMetadata({
    title,
    description: desc ? desc.slice(0, 160) : undefined,
    path: `/properties/${slug}`,
  })
}

export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()

  const { docs } = await payload.find({
    collection: 'properties',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    locale: 'en',
  })

  const property = docs[0]
  if (!property) notFound()
  const p = property as any

  const mapSettings = await getMapSettings()

  const title = locText(p.title) || 'Exclusive Listing'
  const description = locText(p.description)
  const shortDescription = locText(p.shortDescription)
  const locationName = locText(p.location?.name) || 'Oman'
  const locationSlug = p.location?.slug

  // Normalize gallery media from `propertyMedia`. Surface the "Main Cover
  // Photo" first (isPrimary, then sortOrder) so the detail-page hero matches
  // the card/thumbnail.
  const galleryMedia = Array.isArray(p.propertyMedia) && p.propertyMedia.length > 0
    ? [...p.propertyMedia]
        .sort((a: any, b: any) => {
          const pa = a?.isPrimary ? 1 : 0
          const pb = b?.isPrimary ? 1 : 0
          if (pa !== pb) return pb - pa
          return (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0)
        })
        .map((pm: any) => (typeof pm.media === 'object' && pm.media !== null ? { ...pm.media, alt: pm.altText || pm.caption } : pm.media))
        .filter(Boolean)
    : []

  // Price formatting (currency resolved from Site Settings)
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

  // Address
  const addr = p.address || {}
  const addressLine = locText(addr.addressLine)
  const landmark = addr.landmark

  // Specs & Numbers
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
  const storageRooms = typeof p.storageRooms === 'number' && p.storageRooms > 0 ? p.storageRooms : null
  const laundryRooms = typeof p.laundryRooms === 'number' && p.laundryRooms > 0 ? p.laundryRooms : null
  const parkingSpaces = typeof p.parkingSpaces === 'number' && p.parkingSpaces > 0 ? p.parkingSpaces : null

  const mainArea = p.area ? `${p.area} ${areaUnit}` : null
  const builtUpArea = p.builtUpArea ? `${p.builtUpArea} ${areaUnit}` : null
  const carpetArea = p.carpetArea ? `${p.carpetArea} ${areaUnit}` : null
  const plotArea = p.plotArea ? `${p.plotArea} ${areaUnit}` : null
  const balconyArea = p.balconyArea ? `${p.balconyArea} ${areaUnit}` : null
  const terraceArea = p.terraceArea ? `${p.terraceArea} ${areaUnit}` : null

  // Type & Taxonomy
  const typeName = locText(p.propertyType?.name) || p.propertyType?.name || null
  const subtypeName = locText(p.propertySubtype?.name) || p.propertySubtype?.name || null
  const purposeName = p.purpose === 'sale' ? 'For Sale' : p.purpose === 'rent' ? 'For Rent' : 'For Lease'

  // Building details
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

  // Collections / Relationships
  const amenities = Array.isArray(p.amenities) ? p.amenities : []
  const features = Array.isArray(p.features) ? p.features : []
  const floorPlans = Array.isArray(p.floorPlans) ? p.floorPlans : []
  const videos = Array.isArray(p.videos) ? p.videos : []
  const virtualTours = Array.isArray(p.virtualTours) ? p.virtualTours : []
  // Role hierarchy for document access. A document is visible to a viewer if
  // the viewer's rank is >= the document's required accessLevel rank.
  const ACCESS_RANK: Record<string, number> = {
    public: 0,
    customer: 1,
    agent: 2,
    manager: 3,
    admin: 4,
    super_admin: 5,
  }
  const viewerRank = user?.role ? (ACCESS_RANK[user.role] ?? 0) : 0
  const propertyDocuments = Array.isArray(p.propertyDocuments)
    ? p.propertyDocuments.filter((doc: any) => {
        if (!doc?.file?.url) return false
        const required = doc.accessLevel || 'public'
        return viewerRank >= (ACCESS_RANK[required] ?? 0)
      })
    : []

  // Project & Developer
  const projectObj = typeof p.project === 'object' && p.project !== null ? p.project : null
  const projectName = locText(projectObj?.name)
  const projectSlug = projectObj?.slug
  const developerObj = typeof p.developer === 'object' && p.developer !== null ? p.developer : null
  const developerName = locText(developerObj?.name)
  const developerSlug = developerObj?.slug

  // Agent
  const assignedAgent = p.assignedAgent
  const agentName = locText(assignedAgent?.name) || 'Property Specialist'
  const agentPhone = assignedAgent?.phone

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
            <Link href="/properties" className="hover:text-primary transition-colors">
              Properties
            </Link>
          </li>
          {locationSlug && (
            <li>
              <Link href={`/locations/${locationSlug}`} className="hover:text-primary transition-colors">
                {locationName}
              </Link>
            </li>
          )}
          {projectSlug && projectName && (
            <li>
              <Link href={`/projects/${projectSlug}`} className="hover:text-primary transition-colors">
                {projectName}
              </Link>
            </li>
          )}
          <li className="font-semibold text-base-content truncate max-w-xs">{title}</li>
        </ul>
      </nav>

      {/* 2. Visual Gallery Showcase */}
      <PropertyGallery media={galleryMedia} title={title} />

      {/* 3. Header & Fast Insight Bar */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-base-200">
        <div className="flex flex-col gap-2.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-primary font-semibold text-xs py-2.5 px-3">
              {purposeName}
            </span>
            {p.verificationStatus === 'verified' && (
              <span className="badge badge-success text-white font-semibold text-xs py-2.5 px-3 gap-1">
                <FaCheck className="text-[10px]" /> Verified Listing
              </span>
            )}
            {p.listingCategory && p.listingCategory !== 'standard' && (
              <span className="badge badge-outline border-primary text-primary font-semibold text-xs py-2.5 px-3 capitalize">
                {p.listingCategory.replace(/_/g, ' ')}
              </span>
            )}
            {p.reference && (
              <span className="badge badge-ghost font-mono text-[11px] text-base-content/60 py-2.5 px-3">
                Ref: {p.reference}
              </span>
            )}
          </div>

          <h1>
            {title}
          </h1>

          <div className="flex flex-col gap-1 text-sm text-base-content/70">
            <div className="flex items-center gap-2 flex-wrap">
              <FaLocationDot className="text-primary flex-shrink-0" />
              {locationSlug ? (
                <Link
                  href={`/locations/${locationSlug}`}
                  className="hover:text-primary font-medium underline underline-offset-4 decoration-base-300"
                >
                  {locationName}
                </Link>
              ) : (
                <span>{locationName}</span>
              )}

              {projectName && projectSlug && (
                <>
                  <span className="text-base-300">•</span>
                  <Link
                    href={`/projects/${projectSlug}`}
                    className="badge badge-sm badge-outline text-primary text-[11px] font-semibold hover:bg-primary hover:text-white transition-colors"
                  >
                    Part of {projectName}
                  </Link>
                </>
              )}

              {developerName && developerSlug && (
                <>
                  <span className="text-base-300">•</span>
                  <Link href={`/developers/${developerSlug}`} className="hover:text-primary text-xs">
                    By {developerName}
                  </Link>
                </>
              )}
            </div>

            {addressLine && (
              <p className="text-xs text-base-content/50 pl-5">{addressLine}</p>
            )}
          </div>
        </div>

        {/* Pricing / Share Top Box */}
        <div className="flex flex-col items-start md:items-end gap-2 flex-shrink-0">
          <div className="flex flex-col md:items-end">
            <span className="text-xs uppercase tracking-wider font-semibold text-base-content/60">
              {p.priceType === 'on_request' ? 'Pricing' : 'Asking Price'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-display font-bold text-primary">
                {priceLabel}
              </span>
              {pricePeriodLabel && (
                <span className="text-sm font-semibold text-base-content/70">{pricePeriodLabel}</span>
              )}
            </div>
            {originalPriceLabel && (
              <span className="text-xs text-base-content/50 line-through">
                Was {originalPriceLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-1">
            <FavoriteButton propertyId={String(property.id)} />
            <ShareButtons url={`/properties/${slug}`} title={title} />
          </div>
        </div>
      </header>

      {/* 4. Key Stats Summary Strip */}
      <section aria-label="Key property facts" className="w-full">
        <div className="stats stats-vertical sm:stats-horizontal shadow-soft bg-base-100 border border-base-200 w-full rounded-2xl">
          {beds !== null && (
            <div className="stat px-5 py-4">
              <div className="stat-figure text-primary">
                <FaBed className="text-2xl opacity-80" />
              </div>
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Bedrooms
              </div>
              <div className="stat-value text-xl font-display text-base-content">
                {beds} {beds === 1 ? 'Bed' : 'Beds'}
              </div>
              <div className="stat-desc text-xs text-base-content/60 font-medium">
                {masterBeds ? `${masterBeds} Master En-Suite` : 'Comfortable Layout'}
              </div>
            </div>
          )}

          {baths !== null && (
            <div className="stat px-5 py-4">
              <div className="stat-figure text-primary">
                <FaBath className="text-2xl opacity-80" />
              </div>
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Bathrooms
              </div>
              <div className="stat-value text-xl font-display text-base-content">
                {baths} {baths === 1 ? 'Bath' : 'Baths'}
              </div>
              <div className="stat-desc text-xs text-base-content/60 font-medium">
                {guestBaths ? `+${guestBaths} Guest WC` : 'Fitted Sanitary'}
              </div>
            </div>
          )}

          {(builtUpArea || mainArea) && (
            <div className="stat px-5 py-4">
              <div className="stat-figure text-primary">
                <FaRulerCombined className="text-2xl opacity-80" />
              </div>
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Total Area
              </div>
              <div className="stat-value text-xl font-display text-base-content">
                {builtUpArea ?? mainArea}
              </div>
              <div className="stat-desc text-xs text-base-content/60 font-medium">
                {plotArea ? `Plot: ${plotArea}` : 'Built-Up Area (BUA)'}
              </div>
            </div>
          )}

          {typeName && (
            <div className="stat px-5 py-4">
              <div className="stat-figure text-primary">
                <FaBuilding className="text-2xl opacity-80" />
              </div>
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Property Type
              </div>
              <div className="stat-value text-xl font-display text-base-content capitalize">
                {typeName}
              </div>
              <div className="stat-desc text-xs text-base-content/60 font-medium">
                {subtypeName ?? purposeName}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Main Content Grid (8 cols Main, 4 cols Sticky Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Main Content Area */}
        <div className="lg:col-span-8 flex flex-col gap-10">
          {/* Architectural Overview */}
          {(shortDescription || description) && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Eyebrow>Overview</Eyebrow>
                <h2>
                  About This Residence
                </h2>
              </div>
              {shortDescription && (
                <p className="text-base sm:text-lg font-medium text-base-content leading-relaxed">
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

          {/* Comprehensive Specifications & Fact Sheet Grid */}
          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <Eyebrow>Specifications</Eyebrow>
              <h2>
                Property Details &amp; Features
              </h2>
              <p className="text-sm text-base-content/70">
                Full technical, spatial, and building specifications for this listing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Unit Specifications */}
              <div className="p-5 rounded-2xl bg-base-100 border border-base-200 flex flex-col gap-3 shadow-xs">
                <h3 className="font-bold text-sm font-display text-base-content pb-2 border-b border-base-200 flex items-center gap-2">
                  <FaLayerGroup className="text-primary" /> Unit Specifications
                </h3>
                <div className="flex flex-col gap-2 text-xs">
                  {furnishingLabel && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Furnishing</span>
                      <span className="font-semibold text-base-content">{furnishingLabel}</span>
                    </div>
                  )}
                  {typeof p.floorNumberLevel === 'number' && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Floor Level</span>
                      <span className="font-semibold text-base-content">
                        {p.floorNumberLevel === 0 ? 'Ground Floor' : `Floor ${p.floorNumberLevel}`}
                        {p.totalFloors ? ` of ${p.totalFloors}` : ''}
                      </span>
                    </div>
                  )}
                  {orientationLabel && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Orientation</span>
                      <span className="font-semibold text-base-content capitalize">{orientationLabel}</span>
                    </div>
                  )}
                  {viewsList.length > 0 && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">View</span>
                      <span className="font-semibold text-base-content capitalize">{viewsList.join(', ')}</span>
                    </div>
                  )}
                  {parkingSpaces && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Parking</span>
                      <span className="font-semibold text-base-content">{parkingSpaces} Dedicated Bays</span>
                    </div>
                  )}
                  {carpetArea && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Usable Floor Area</span>
                      <span className="font-semibold text-base-content">{carpetArea}</span>
                    </div>
                  )}
                  {balconyArea && (
                    <div className="flex justify-between py-1">
                      <span className="text-base-content/60">Balcony Space</span>
                      <span className="font-semibold text-base-content">{balconyArea}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Room Breakdown & Building Info */}
              <div className="p-5 rounded-2xl bg-base-100 border border-base-200 flex flex-col gap-3 shadow-xs">
                <h3 className="font-bold text-sm font-display text-base-content pb-2 border-b border-base-200 flex items-center gap-2">
                  <FaBuilding className="text-primary" /> Rooms &amp; Building Details
                </h3>
                <div className="flex flex-col gap-2 text-xs">
                  {livingRooms && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Living Rooms</span>
                      <span className="font-semibold text-base-content">{livingRooms}</span>
                    </div>
                  )}
                  {diningRooms && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Dining Rooms</span>
                      <span className="font-semibold text-base-content">{diningRooms}</span>
                    </div>
                  )}
                  {kitchens && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Kitchens</span>
                      <span className="font-semibold text-base-content">{kitchens}</span>
                    </div>
                  )}
                  {maidRooms && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Maid&apos;s Room</span>
                      <span className="font-semibold text-base-content">
                        Yes {p.maidBathrooms ? '(En-Suite)' : ''}
                      </span>
                    </div>
                  )}
                  {studyRooms && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Home Study / Office</span>
                      <span className="font-semibold text-base-content">{studyRooms} Room</span>
                    </div>
                  )}
                  {p.yearBuilt && (
                    <div className="flex justify-between py-1 border-b border-base-200/50">
                      <span className="text-base-content/60">Year Built</span>
                      <span className="font-semibold text-base-content">{p.yearBuilt}</span>
                    </div>
                  )}
                  {p.constructionStatus && (
                    <div className="flex justify-between py-1">
                      <span className="text-base-content/60">Construction Status</span>
                      <span className="font-semibold text-base-content capitalize">
                        {p.constructionStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Unit Floor Plans Section (if uploaded) */}
          {floorPlans.length > 0 && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <Eyebrow>Floor Plans &amp; Layouts</Eyebrow>
                <h2>
                  Architectural Blueprints
                </h2>
                <p className="text-sm text-base-content/70">
                  Detailed spatial specifications, room configurations, and dimension layouts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {floorPlans.map((plan: any, idx: number) => {
                  const planImg = plan.file?.url
                  const isPdf =
                    plan.file?.mimeType === 'application/pdf' ||
                    /\.pdf(\?|$)/i.test(planImg ?? '')
                  return (
                    <div
                      key={plan.id ?? idx}
                      className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft flex flex-col"
                    >
                      <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-4 border border-base-200 flex-1 justify-between">
                        {planImg ? (
                          <a
                            href={planImg}
                            target="_blank"
                            rel="noreferrer"
                            className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-base-200 border border-base-200 flex items-center justify-center p-2 group"
                          >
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
                                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                                loading="lazy"
                              />
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                              <FaArrowUpRightFromSquare /> Click to View Full Size
                            </div>
                          </a>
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
                            {typeof plan.area === 'number' && (
                              <span className="flex items-center gap-1.5">
                                <FaRulerCombined className="text-primary" /> {plan.area} {areaUnit}
                              </span>
                            )}
                            {plan.floor && (
                              <span className="badge badge-sm badge-ghost text-[11px]">
                                {plan.floor}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Virtual Tours & Video Walkthrough Section */}
          {(virtualTours.length > 0 || videos.length > 0) && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <Eyebrow>Media Walkthrough</Eyebrow>
                <h2>
                  Virtual Tour &amp; Video Walkthrough
                </h2>
                <p className="text-sm text-base-content/70">
                  Explore the interior and walkthrough media for this property.
                </p>
              </div>

              <div className="flex flex-col gap-6">
                {/* 360 Virtual Tours */}
                {virtualTours.map((vt: any, i: number) => (
                  <div
                    key={vt.id ?? i}
                    className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft overflow-hidden"
                  >
                    <div className="rounded-[calc(1.5rem-0.375rem)] overflow-hidden aspect-[16/9] w-full bg-black">
                      <iframe
                        src={vt.tourUrl}
                        title={`${title} 360 Virtual Tour`}
                        className="w-full h-full border-0"
                        allowFullScreen
                      />
                    </div>
                  </div>
                ))}

                {/* Videos */}
                {videos.map((vid: any, i: number) => {
                  const embedUrl = getEmbedVideoUrl(vid.videoUrl, vid.provider)
                  return (
                    <div
                      key={vid.id ?? i}
                      className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft overflow-hidden"
                    >
                      <div className="rounded-[calc(1.5rem-0.375rem)] overflow-hidden aspect-[16/9] w-full bg-black">
                        {embedUrl ? (
                          <iframe
                            src={embedUrl}
                            title={vid.caption || `${title} Video`}
                            className="w-full h-full border-0"
                            allowFullScreen
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-xs">
                            <a href={vid.videoUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                              Watch Video ↗
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Features & Amenities Badges */}
          {(features.length > 0 || amenities.length > 0) && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <Eyebrow>Amenities &amp; Features</Eyebrow>
                <h2>
                  Included Amenities &amp; Lifestyle Highlights
                </h2>
              </div>

              {/* Unique Features */}
              {features.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
                    Property Features
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {features.map((f: any) => (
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

              {/* Community Amenities */}
              {amenities.length > 0 && (
                <div className="flex flex-col gap-2.5 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-base-content/70">
                    Community &amp; Building Facilities
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {amenities.map((a: any) => (
                      <span
                        key={`amenity-${a.id}`}
                        className="badge badge-lg bg-base-100 border-base-200 text-xs font-semibold py-3 px-3.5 gap-1.5 shadow-2xs text-base-content"
                      >
                        {a.icon ? (
                          <Icon name={a.icon} className="text-[12px] text-primary" />
                        ) : (
                          <span className="text-primary font-bold">✓</span>
                        )}
                        <span>{locText(a.name) || a.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Location & Map */}
          {p.latitude && p.longitude && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <Eyebrow>Neighborhood</Eyebrow>
                  <h2>
                    Location &amp; Coordinates
                  </h2>
                  <p className="text-sm text-base-content/70">
                    Situated in {locationName}, providing convenient access to major highways and city amenities.
                  </p>
                  {(addressLine || landmark) && (
                    <p className="flex items-center gap-1.5 text-xs text-base-content/60 mt-1">
                      <FaLocationDot className="text-primary/70 flex-shrink-0" />
                      <span>
                        {addressLine ? addressLine : ''}
                        {landmark ? ` (Near ${landmark})` : ''}
                      </span>
                    </p>
                  )}
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`}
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
                    lat={Number(p.latitude)}
                    lng={Number(p.longitude)}
                    zoom={typeof p.mapZoom === 'number' ? p.mapZoom : 15}
                    height={360}
                    provider={mapSettings.provider}
                    googleMapsApiKey={mapSettings.googleMapsApiKey}
                    maplibreStyleUrl={mapSettings.maplibreStyleUrl}
                  />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Sticky Sidebar Area */}
        <aside className="lg:col-span-4 flex flex-col gap-6 sticky top-24">
          {/* Quick Enquiry & Action Tabs */}
          <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
            <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-6 flex flex-col gap-4 border border-base-200">
              <div className="flex flex-col pb-3 border-b border-base-200">
                <span className="text-xs uppercase tracking-wider font-semibold text-base-content/60">
                  {p.purpose === 'rent' ? 'Rental Rate' : 'Price'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-display font-bold text-primary">
                    {priceLabel}
                  </span>
                  {pricePeriodLabel && (
                    <span className="text-xs font-semibold text-base-content/70">{pricePeriodLabel}</span>
                  )}
                </div>
              </div>

              <PropertyActionTabs propertyId={String(p.id)} authenticated={Boolean(user)} />
            </div>
          </div>

          {/* Assigned Agent Contact Card */}
          {assignedAgent && (
            <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
              <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-4 border border-base-200">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary font-display font-bold text-lg flex items-center justify-center flex-shrink-0">
                    {typeof agentName === 'string' ? agentName.slice(0, 2).toUpperCase() : 'AG'}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Listing Advisor
                    </span>
                    <h3 className="text-base font-bold font-display text-base-content truncate">
                      {agentName}
                    </h3>
                    <span className="text-xs text-base-content/60">Verified Licensed Partner</span>
                  </div>
                </div>

                {agentPhone && (
                  <a
                    href={`https://api.whatsapp.com/send?phone=${agentPhone.replace(/[^0-9]/g, '')}&text=Hi%20${encodeURIComponent(agentName)},%20I%20am%20interested%20in%20${encodeURIComponent(title)}%20(Ref:%20${p.reference || ''})`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm rounded-xl w-full font-semibold text-xs gap-1.5"
                  >
                    <span>Contact via WhatsApp</span>
                    <span>↗</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Downloadable Documents / Brochure */}
          {propertyDocuments.length > 0 && (
            <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
              <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-3 border border-base-200">
                <h3 className="font-bold text-sm font-display text-base-content pb-2 border-b border-base-200">
                  Property Documents &amp; Brochure
                </h3>
                <div className="flex flex-col gap-2">
                  {propertyDocuments.map((doc: any, i: number) => {
                    const docTitle = locText(doc.documentType?.name) || 'Property Document'
                    return (
                      <a
                        key={doc.id ?? i}
                        href={doc.file?.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-3 rounded-xl bg-base-200/50 hover:bg-base-200 border border-base-200 flex items-center justify-between transition-colors text-xs font-semibold text-base-content gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <FaFilePdf className="text-error text-base flex-shrink-0" />
                          <span className="truncate">{docTitle}</span>
                        </div>
                        <span className="text-primary text-[11px]">Download ↓</span>
                      </a>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* AI Listing Assistant */}
          <ListingAssistant propertyTitle={title} />

          {/* Social Share Box */}
          <div className="p-4 rounded-2xl bg-base-100 border border-base-200 flex items-center justify-between shadow-xs">
            <span className="text-xs font-semibold text-base-content/70">Share Listing:</span>
            <ShareButtons url={`/properties/${slug}`} title={title} />
          </div>
        </aside>
      </div>

      {/* 6. Sticky Mobile Action Bar */}
      <MobileEnquiryBar priceLabel={priceLabel} pricePeriodLabel={pricePeriodLabel} />
    </article>
  )
}
