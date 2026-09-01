import { getPayload } from 'payload'
import config from '@/payload.config'
import { DeveloperCard } from '@/components/DeveloperCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaBuilding } from 'react-icons/fa6'
import { getLocale } from 'next-intl/server'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 12

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Real Estate Developers',
    description: 'Explore verified master developers and architectural visionaries building Oman’s premier residential communities.',
  })
}

export default async function DevelopersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [payload, locale] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
  ])

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const [result, { docs: projects }] = await Promise.all([
    payload
      .find({ collection: 'developers', limit: PAGE_SIZE, page, depth: 1, locale: locale as any })
      .catch(() => ({ docs: [] as any[], totalPages: 0, page: 1, totalDocs: 0 })),
    payload
      .find({ collection: 'projects', where: { status: { equals: 'active' } }, limit: 500, depth: 0, locale: locale as any })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const counts = new Map<string, number>()
  for (const proj of projects) {
    if (!proj.developer) continue
    const key = String((proj.developer as any).id ?? proj.developer)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Developers' }]} />

      <PageHeader
        eyebrow="Verified Partners"
        title="Developers"
        description="Discover the visionary development houses shaping the future of architecture, master-planned communities, and luxury living across Oman."
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Verified Partners
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">{result.totalDocs}</div>
            </div>
          </div>
        }
      />

      {result.docs.length === 0 ? (
        <EmptyState
          title="No developers listed yet"
          description="Please check back soon as we onboard new partners."
          icon={<FaBuilding className="text-4xl text-base-content/30" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.docs.map((d: any) => (
            <DeveloperCard key={d.id} developer={{ ...d, projectCount: counts.get(String(d.id)) ?? 0 }} />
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
