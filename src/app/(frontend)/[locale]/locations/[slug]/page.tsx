import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { EmptyState } from '@/components/EmptyState'
import { LocationCard } from '@/components/LocationCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { PropertyGrid } from '@/components/primitives/PropertyGrid'
import { buildPageMetadata, extractEntitySeo } from '@/lib/siteSettings'
import { locText } from '@/lib/i18n-text'
import { getLocale } from 'next-intl/server'
import {
  cachedLocationBySlug,
  cachedChildLocations,
  cachedLocationProperties,
} from '@/lib/cachedQueries'

export const dynamic = 'force-dynamic'

const TYPE_LABELS: Record<string, string> = {
  governorate: 'Governorate',
  wilayat: 'Wilayat',
  city: 'City',
  area: 'Area',
  neighborhood: 'Neighborhood',
  landmark: 'Landmark',
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const location = await cachedLocationBySlug(slug, locale)
  if (!location) return buildPageMetadata({ title: 'Location not found' })
  const seo = extractEntitySeo(location)
  const name = locText((location as any).name, locale) || 'Location'
  const fallbackTitle = `Properties in ${name}`
  const title = seo.title || fallbackTitle
  const description = (seo.description || locText((location as any).description, locale))?.slice(0, 160)
  return buildPageMetadata({
    title,
    description: description || undefined,
    image: seo.image,
    path: `/locations/${slug}`,
    locale,
  })
}

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const locale = await getLocale()
  const location = (await cachedLocationBySlug(slug, locale)) as any

  if (!location) notFound()

  const name = locText(location.name, locale)
  const description = locText(location.description, locale)

  // Resolve parent chain for the breadcrumb.
  const chain: any[] = []
  let node = location
  let guard = 0
  while (node.parent && guard < 5) {
    chain.unshift(node.parent)
    node = node.parent
    guard++
  }

  // Fetch child locations and properties in parallel.
  const [children, properties] = await Promise.all([
    cachedChildLocations(location.id, locale),
    cachedLocationProperties(location.id, locale),
  ])

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Locations', href: '/locations' },
    ...chain.map((anc) => ({ label: locText(anc.name, locale), href: `/locations/${anc.slug}` })),
    { label: name },
  ]

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={breadcrumbItems} />

      <PageHeader
        eyebrow={TYPE_LABELS[location.type] ?? location.type}
        title={name}
        description={description}
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Listings
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">
                {properties.docs.length}
              </div>
            </div>
          </div>
        }
      />

      {/* Sub-areas */}
      {children.length > 0 && (
        <section className="flex flex-col gap-6">
          <SectionHeader eyebrow="Sub-areas" title={`Areas in ${name}`} />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((c: any) => (
              <LocationCard key={c.id} location={c} />
            ))}
          </div>
        </section>
      )}

      {/* Properties */}
      <section className="flex flex-col gap-6">
        <SectionHeader
          eyebrow="Inventory"
          title={`Properties in ${name}`}
          action={
            <Link
              href={`/properties/search?location=${location.id}`}
              className="link link-primary font-medium whitespace-nowrap"
            >
              View all listings →
            </Link>
          }
        />
        <PropertyGrid
          properties={properties.docs as any[]}
          empty={
            <EmptyState
              title="No listings yet"
              description="There are no listings available in this area at the moment."
              icon={
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="m3 9 18 0" />
                  <path d="m9 21 0-12" />
                </svg>
              }
            />
          }
        />
      </section>
    </article>
  )
}
