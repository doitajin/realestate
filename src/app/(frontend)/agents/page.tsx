import { getPayload } from 'payload'
import config from '@/payload.config'
import { AgentCard } from '@/components/AgentCard'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'
import { FaUserTie, FaShieldHalved, FaHandshake } from 'react-icons/fa6'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Our Real Estate Agents',
  description: 'Meet our trusted licensed real estate advisors and property experts in Oman.',
})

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
    <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col gap-10">
      {/* Breadcrumbs */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumb">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li className="font-semibold text-base-content">Agents</li>
        </ul>
      </nav>

      {/* Header Banner */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-base-200">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
              <FaShieldHalved className="text-[10px]" /> Verified Advisory Network
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-base-content tracking-tight">
            Our Real Estate Advisors
          </h1>
          <p className="text-base sm:text-lg text-base-content/70 leading-relaxed">
            Connect directly with experienced, licensed property specialists dedicated to guiding you through acquisitions, rentals, and portfolio investments across Oman.
          </p>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="stats bg-base-100 border border-base-200 shadow-2xs rounded-2xl">
            <div className="stat px-5 py-3">
              <div className="stat-title text-xs font-bold uppercase tracking-wider text-base-content/60">Active Advisors</div>
              <div className="stat-value text-2xl font-display font-bold text-primary">{agents.length}</div>
            </div>
          </div>
          <Link
            href="/become-an-agent"
            className="btn btn-outline rounded-2xl text-xs sm:text-sm font-semibold gap-2 h-14 px-5 border-base-300 hover:border-primary"
          >
            <FaHandshake className="text-primary text-base" />
            <span>Become an Agent</span>
          </Link>
        </div>
      </header>

      {/* Agents Grid */}
      {agents.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-4 bg-base-100 border border-base-200 rounded-3xl">
          <FaUserTie className="text-4xl text-base-content/30" />
          <h3 className="text-lg font-bold text-base-content">No active agents listed yet</h3>
          <p className="text-sm text-base-content/60">Please check back soon as our advisory team expands.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </article>
  )
}
