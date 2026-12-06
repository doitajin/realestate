import type { Metadata } from 'next'
import { AgentsGridClient } from '@/components/EntityPagesClient'
import { listAgents } from '@/lib/repo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Licensed Real Estate Advisors in Oman',
  description: 'Meet Oman Property’s MOHUP-licensed in-house bilingual real estate advisors.',
}

export default async function AgentsPage() {
  const agents = await listAgents()
  return <AgentsGridClient agents={agents} />
}
