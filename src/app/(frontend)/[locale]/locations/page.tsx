import { getPayload } from 'payload'
import config from '@/payload.config'
import { LocationCard } from '@/components/LocationCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { SectionHeader } from '@/components/primitives/SectionHeader'
import { buildPageMetadata } from '@/lib/siteSettings'
import { getLocale, getTranslations } from 'next-intl/server'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'locations', path: '/locations', locale })
}

export default async function LocationsPage() {
  const [payload, locale, t, tNav] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
    getTranslations('locations'),
    getTranslations('nav'),
  ])

  const { docs: locations } = await payload
    .find({
      collection: 'locations',
      where: { isActive: { equals: true } },
      sort: 'sortOrder',
      limit: 200,
      depth: 0,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[] }))

  const { docs: properties } = await payload
    .find({
      collection: 'properties',
      where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
      limit: 500,
      depth: 0,
    })
    .catch(() => ({ docs: [] as any[] }))
  const counts = new Map<string, number>()
  for (const prop of properties) {
    if (!prop.location) continue
    const key = String((prop.location as any).id ?? prop.location)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const grouped: Record<string, any[]> = {}
  for (const loc of locations) {
    if (!grouped[loc.type]) grouped[loc.type] = []
    grouped[loc.type].push({ ...loc, propertyCount: counts.get(String(loc.id)) ?? 0 })
  }

  const order = ['governorate', 'wilayat', 'city', 'area', 'neighborhood', 'landmark']
  const TYPE_KEYS: Record<string, string> = {
    governorate: 'governorate',
    wilayat: 'wilayat',
    city: 'city',
    area: 'area',
    neighborhood: 'neighborhood',
    landmark: 'landmark',
  }

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: tNav('home'), href: '/' }, { label: tNav('locations') }]} />

      <PageHeader
        eyebrow={t('pageTitle')}
        title={t('pageTitle')}
        description={t('pageSubtitle')}
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                {t('pageTitle')}
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">{locations.length}</div>
            </div>
          </div>
        }
      />

      {order.map((type) => {
        const items = grouped[type]
        if (!items || items.length === 0) return null
        return (
          <section key={type} className="flex flex-col gap-6">
            <SectionHeader eyebrow={t(TYPE_KEYS[type])} title={t(TYPE_KEYS[type])} />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((loc) => (
                <LocationCard key={loc.id} location={loc} />
              ))}
            </div>
          </section>
        )
      })}
    </article>
  )
}