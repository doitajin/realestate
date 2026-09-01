import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const dynamic = 'force-dynamic'

export default async function AgentPerformancePage() {
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-display font-bold text-base-content">Performance</h1>
        <p className="mt-1 text-sm text-base-content/70">Your activity summary.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card bg-base-100 shadow-sm">
            <div className="card-body items-center text-center gap-1">
              <div className="text-3xl font-display font-bold text-primary">{s.value}</div>
              <div className="text-sm text-base-content/70">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
