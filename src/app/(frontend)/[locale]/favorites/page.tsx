import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { PropertyGrid } from '@/components/primitives/PropertyGrid'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/primitives/PageHeader'
import { Pagination } from '@/components/Pagination'
import { loadCurrencyConfig } from '@/lib/format'
import type { PublicPropertyDTO } from '@/services/property.types'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import { buildPageMetadata } from '@/lib/siteSettings'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'favorites', path: '/favorites', locale })
}

const PAGE_SIZE = 12

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [payload, locale, t] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
    getTranslations('favorites'),
  ])
  await loadCurrencyConfig()
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect(getLocalizedPath(locale, '/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const favs = await payload.find({
    collection: 'favorites',
    where: { customer: { equals: user.id } },
    depth: 2,
    limit: PAGE_SIZE,
    page,
    locale: locale as any,
  })

  const properties: PublicPropertyDTO[] = (favs.docs as any[])
    .map((f) => f.property)
    .filter(Boolean)
    .map((p) => ({
      id: p.id,
      title: pickLocalized(p.title, locale),
      slug: p.slug,
      purpose: p.purpose,
      propertyType: p.propertyType
        ? { id: p.propertyType.id, name: pickLocalized(p.propertyType.name, locale), slug: p.propertyType.slug }
        : null,
      status: p.status,
      price: p.price,
      currency: p.currency,
      pricePeriod: p.pricePeriod,
      bedrooms: p.bedrooms ?? undefined,
      bathrooms: p.bathrooms ?? undefined,
      area: p.area ?? undefined,
      location: p.location
        ? { id: p.location.id, name: pickLocalized(p.location.name, locale), slug: p.location.slug }
        : null,
      primaryImage: Array.isArray(p.media) && p.media[0] ? { url: p.media[0].url, alt: p.media[0].alt } : null,
      agent: p.assignedAgent
        ? { id: p.assignedAgent.id, name: pickLocalized(p.assignedAgent.name, locale) }
        : null,
      featured: Boolean(p.featured),
    }))

  return (
    <div className="mx-auto my-12 max-w-6xl px-4 sm:py-16">
      <PageHeader title={t('pageTitle')} description={t('pageSubtitle')} />

      <div className="mt-8">
        <PropertyGrid
          properties={properties}
          empty={
            <EmptyState
              title={t('emptyTitle')}
              description={t('emptyDesc')}
              icon={
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 12 5 5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z" />
                </svg>
              }
              action={{ href: '/properties', label: t('browseCta') }}
            />
          }
        />
      </div>

      <div className="mt-8 flex justify-center">
        <Pagination
          page={favs.page ?? 1}
          totalPages={favs.totalPages}
          basePath="/favorites"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}