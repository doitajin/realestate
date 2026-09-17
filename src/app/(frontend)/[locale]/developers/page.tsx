import { DeveloperCard } from '@/components/DeveloperCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaBuilding } from 'react-icons/fa6'
import { getLocale, getTranslations } from 'next-intl/server'
import { cachedDevelopersList, cachedActiveProjectDeveloperIds } from '@/lib/cachedQueries'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'developers', path: '/developers', locale })
}

export default async function DevelopersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [locale, t, tNav] = await Promise.all([
    getLocale(),
    getTranslations('developers'),
    getTranslations('nav'),
  ])

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const [result, counts] = await Promise.all([
    cachedDevelopersList(locale, page),
    cachedActiveProjectDeveloperIds(locale),
  ])

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: tNav('home'), href: '/' }, { label: tNav('developers') }]} />

      <PageHeader
        eyebrow={t('pageTitle')}
        title={tNav('developers')}
        description={t('pageSubtitle')}
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                {t('pageTitle')}
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">{result.totalDocs}</div>
            </div>
          </div>
        }
      />

      {result.docs.length === 0 ? (
        <EmptyState
          title={t('noDevelopers')}
          description={t('noDevelopersDesc')}
          icon={<FaBuilding className="text-4xl text-base-content/30" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.docs.map((d: any) => (
            <DeveloperCard key={d.id} developer={{ ...d, projectCount: counts[String(d.id)] ?? 0 }} />
          ))}
        </div>
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath="/developers"
          params={sp as Record<string, string>}
        />
      </div>
    </article>
  )
}