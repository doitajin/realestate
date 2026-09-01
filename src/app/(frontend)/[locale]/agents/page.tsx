import { getPayload } from 'payload'
import config from '@/payload.config'
import { AgentCard } from '@/components/AgentCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaUserTie, FaHandshake } from 'react-icons/fa6'
import Link from 'next/link'
import { getLocale } from 'next-intl/server'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 12

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Our Real Estate Agents',
    description: 'Meet our trusted licensed real estate advisors and property experts in Oman.',
  })
}

export default async function AgentsPage({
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

  const result = await payload
    .find({
      collection: 'users',
      where: { role: { equals: 'agent' }, status: { equals: 'active' } },
      limit: PAGE_SIZE,
      page,
      depth: 1,
      locale: locale as any,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as any[], totalPages: 0, page: 1, totalDocs: 0 }))

  return (
    <article className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Agents' }]} />

      <PageHeader
        eyebrow="Verified Advisory Network"
        title="Our Real Estate Advisors"
        description="Connect directly with experienced, licensed property specialists dedicated to guiding you through acquisitions, rentals, and portfolio investments across Oman."
        stats={
          <div className="stats rounded-2xl border border-base-200 bg-base-100 shadow-2xs">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">
                Active Advisors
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
            <span>Become an Agent</span>
          </Link>
        }
      />

      {result.docs.length === 0 ? (
        <EmptyState
          title="No active agents listed yet"
          description="Please check back soon as our advisory team expands."
          icon={<FaUserTie className="text-4xl text-base-content/30" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.docs.map((agent) => (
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
