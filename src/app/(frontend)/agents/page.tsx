import { getPayload } from 'payload'
import config from '@/payload.config'
import { AgentCard } from '@/components/AgentCard'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaUserTie, FaHandshake } from 'react-icons/fa6'
import Link from 'next/link'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Our Real Estate Agents',
    description: 'Meet our trusted licensed real estate advisors and property experts in Oman.',
  })
}

export default async function AgentsPage() {
  const payload = await getPayload({ config: await config })

  const { docs: agents } = await payload
    .find({
      collection: 'users',
      where: { role: { equals: 'agent' }, status: { equals: 'active' } },
      limit: 100,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as any[] }))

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
              <div className="stat-value font-display text-2xl font-bold text-primary">{agents.length}</div>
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

      {agents.length === 0 ? (
        <EmptyState
          title="No active agents listed yet"
          description="Please check back soon as our advisory team expands."
          icon={<FaUserTie className="text-4xl text-base-content/30" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </article>
  )
}
