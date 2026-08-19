import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function AgentPerformancePage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const [leads, viewings, followUps, activities] = await Promise.all([
    payload
      .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, limit: 1, depth: 0, user })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'viewing-requests', where: { assignedAgent: { equals: user.id } }, limit: 1, depth: 0, user })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'follow-ups', where: { agent: { equals: user.id }, status: { equals: 'pending' } }, limit: 1, depth: 0, user })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'lead-activities', where: { agent: { equals: user.id } }, limit: 1, depth: 0, user })
      .catch(() => ({ totalDocs: 0 })),
  ])

  // Detailed lead breakdowns
  const allLeads = await payload
    .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, limit: 1000, depth: 0, user })
    .catch(() => ({ docs: [] as any[] }))
  const allViewings = await payload
    .find({ collection: 'viewing-requests', where: { assignedAgent: { equals: user.id } }, limit: 1000, depth: 0, user })
    .catch(() => ({ docs: [] as any[] }))
  const allFollowUps = await payload
    .find({ collection: 'follow-ups', where: { agent: { equals: user.id } }, limit: 1000, depth: 0, user })
    .catch(() => ({ docs: [] as any[] }))

  const countBy = (docs: any[], field: string, value: any) =>
    docs.filter((d) => d[field] === value).length

  const contacted = countBy(allLeads.docs, 'status', 'contacted')
  const qualified = allLeads.docs.filter((d: any) =>
    ['qualified', 'viewing_requested', 'viewing_scheduled', 'negotiating', 'converted'].includes(d.status),
  ).length
  const converted = countBy(allLeads.docs, 'status', 'converted')
  const lost = countBy(allLeads.docs, 'status', 'lost')
  const completedViewings = countBy(allViewings.docs, 'status', 'completed')
  const overdueFus = allFollowUps.docs.filter(
    (f: any) => f.status === 'pending' && f.dueDate && new Date(f.dueDate).getTime() < new Date().getTime(),
  ).length

  const stats = [
    { label: 'Leads Received', value: leads.totalDocs },
    { label: 'Contacted', value: contacted },
    { label: 'Qualified', value: qualified },
    { label: 'Viewings', value: viewings.totalDocs },
    { label: 'Completed Viewings', value: completedViewings },
    { label: 'Conversions', value: converted },
    { label: 'Lost Leads', value: lost },
    { label: 'Overdue Follow-ups', value: overdueFus },
    { label: 'Activities Logged', value: activities.totalDocs },
  ]

  return (
    <div className="dashboard">
      <h1>Performance</h1>
      <p className="muted">Your activity summary.</p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '1rem',
          marginTop: '1rem',
        }}
      >
        {stats.map((s) => (
          <div key={s.label} className="card bg-base-100 shadow p-4">
            <div className="text-2xl font-bold text-primary">{s.value}</div>
            <div className="muted text-sm">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
