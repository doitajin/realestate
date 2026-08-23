import { getPayload } from 'payload'
import config from '@/payload.config'
import { AgentCard } from '@/components/AgentCard'
import Link from 'next/link'
import { buildPageMetadata } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata({
  title: 'Agents',
  description: 'Meet our trusted real estate agents in Oman.',
})

export default async function AgentsPage() {
  const payload = await getPayload({ config: await config })

  // Users are not publicly readable via normal access control; agents are
  // intentionally public-facing, so override access and expose only safe fields.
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
    <div>
      <h1>Our Agents</h1>
      <p className="muted">Speak directly with the team behind our listings.</p>
      <p>
        <Link href="/become-an-agent" className="btn-primary">
          Become an agent
        </Link>
      </p>
      {agents.length === 0 ? (
        <p className="empty">No agents listed yet.</p>
      ) : (
        <div className="property-grid">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </div>
  )
}