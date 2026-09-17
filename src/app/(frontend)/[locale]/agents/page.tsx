import { AgentCard } from '@/components/AgentCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaUserTie, FaHandshake } from 'react-icons/fa6'
import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import { cachedAgentsList } from '@/lib/cachedQueries'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({ key: 'agents', path: '/agents', locale })
}

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [locale, t, tNav] = await Promise.all([
    getLocale(),
    getTranslations('agents'),
    getTranslations('nav'),
  ])

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const result = await cachedAgentsList(locale, page)

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: tNav('home'), href: '/' }, { label: tNav('agents') }]} />

      <PageHeader
        eyebrow={t('verifiedNetwork')}
        title={t('pageTitle')}
        description={t('pageSubtitle')}
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                {t('activeAdvisors')}
              </div>
              <div className="stat-value font-display text-2xl font-bold text-primary">{result.totalDocs}</div>
            </div>
          </div>
        }
        actions={
          <Link
            href="/become-an-agent"
            className="btn btn-outline h-14 rounded-2xl gap-2 border-base-300 px-5 text-xs font-semibold hover:border-primary sm:text-sm"
          >
            <FaHandshake className="text-primary text-base" />
            <span>{tNav('becomeAgent')}</span>
          </Link>
        }
      />

      {result.docs.length === 0 ? (
        <EmptyState
          title={t('noAgents')}
          description={t('noAgentsDesc')}
          icon={<FaUserTie className="text-4xl text-base-content/30" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.docs.map((agent: any) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath="/agents"
          params={sp as Record<string, string>}
        />
      </div>
    </article>
  )
}