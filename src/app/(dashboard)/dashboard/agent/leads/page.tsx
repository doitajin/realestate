import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  qualified: 'Qualified',
  viewing_requested: 'Viewing Requested',
  viewing_scheduled: 'Viewing Scheduled',
  negotiating: 'Negotiating',
  converted: 'Converted',
  lost: 'Lost',
}

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
}

export default async function AgentLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const priority = typeof sp.priority === 'string' ? sp.priority : ''

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (priority) where.priority = { equals: priority }

  const result = await payload
    .find({ collection: 'enquiries', where, depth: 1, limit: 50, sort: '-createdAt', user })
    .catch(() => ({ docs: [] as any[], totalDocs: 0 }))

  return (
    <div className="dashboard">
      <div className="section-head">
        <h1>My Leads</h1>
        <span className="muted">{result.totalDocs} assigned</span>
      </div>

      <form className="filter-panel mb-4" method="get">
        <div className="filter-body" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: 140 }}>
            <label>Status</label>
            <select name="status" defaultValue={status} className="select select-bordered select-sm">
              <option value="">All</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: '1', minWidth: 140 }}>
            <label>Priority</label>
            <select name="priority" defaultValue={priority} className="select select-bordered select-sm">
              <option value="">All</option>
              {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="submit" className="btn btn-primary btn-sm">
              Filter
            </button>
          </div>
        </div>
      </form>

      {result.totalDocs === 0 ? (
        <p className="muted">No leads assigned to you.</p>
      ) : (
        <ul className="simple-list card bg-base-100 shadow-sm p-4 divide-y">
          {result.docs.map((e: any) => (
            <li key={e.id} className="flex items-center justify-between py-3">
              <div>
                <Link href={`/dashboard/agent/leads/${e.id}`} className="font-semibold">
                  {e.reference ?? `Lead #${e.id}`}
                </Link>
                <div className="muted text-sm">
                  {e.property?.title?.en ?? e.property?.title ?? 'Property'} ·{' '}
                  {e.customer?.name ?? e.guestName ?? 'Customer'}
                </div>
              </div>
              <div className="text-right">
                <span className="status-pill">{STATUS_LABELS[e.status] ?? e.status}</span>
                <div className="muted text-xs mt-1">{PRIORITY_LABELS[e.priority] ?? e.priority}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
