import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'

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
      <PageHeader
        title="My Leads"
        description={`${result.totalDocs} assigned client enquiries and leads`}
        actions={
          <ExportBar
            filename="my-leads-export"
            title="RealEstate.om — My Leads"
            rows={result.docs.map((e: any) => ({
              reference: e.reference ?? `Lead #${e.id}`,
              property: e.property?.title?.en ?? e.property?.title ?? 'General Enquiry',
              client: e.customer?.name ?? e.guestName ?? 'Guest',
              email: e.customer?.email ?? e.guestEmail ?? '',
              phone: e.customer?.phone ?? e.guestPhone ?? '',
              status: STATUS_LABELS[e.status] ?? e.status,
              priority: PRIORITY_LABELS[e.priority] ?? e.priority ?? 'Normal',
              date: new Date(e.createdAt).toLocaleDateString(),
            }))}
            columns={[
              { header: 'Reference', key: 'reference' },
              { header: 'Property', key: 'property' },
              { header: 'Client', key: 'client' },
              { header: 'Email', key: 'email' },
              { header: 'Phone', key: 'phone' },
              { header: 'Status', key: 'status' },
              { header: 'Priority', key: 'priority' },
              { header: 'Date', key: 'date' },
            ]}
          />
        }
      />

      <div className="dashboard-section" style={{ padding: '1rem 1.25rem' }}>
        <form method="get" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1', minWidth: 160 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Status</label>
            <select name="status" defaultValue={status} className="select" style={{ width: '100%', height: '38px' }}>
              <option value="">All Statuses</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: '1', minWidth: 160 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Priority</label>
            <select name="priority" defaultValue={priority} className="select" style={{ width: '100%', height: '38px' }}>
              <option value="">All Priorities</option>
              {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="btn btn-primary" style={{ height: '38px', padding: '0 1.25rem' }}>
              Filter
            </button>
          </div>
        </form>
      </div>

      {result.totalDocs === 0 ? (
        <EmptyState
          title="No leads found"
          description="No leads matched your selected filter criteria."
        />
      ) : (
        <div className="table-responsive">
          <table className="dashboard-data-table">
            <thead>
              <tr>
                <th>Lead / Ref</th>
                <th>Property</th>
                <th>Client / Contact</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((e: any) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`/dashboard/agent/leads/${e.id}`} className="table-cell-title">
                      {e.reference ?? `Lead #${e.id}`}
                    </Link>
                  </td>
                  <td>
                    <span className="table-cell-title" style={{ fontWeight: 600 }}>
                      {e.property?.title?.en ?? e.property?.title ?? 'General Enquiry'}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      {e.customer?.name ?? e.guestName ?? 'Guest'}
                    </div>
                    {(e.customer?.email || e.guestEmail || e.customer?.phone || e.guestPhone) && (
                      <div className="table-cell-sub">
                        {e.customer?.email ?? e.guestEmail ?? ''}
                        {(e.customer?.phone || e.guestPhone) ? ` · ${e.customer?.phone ?? e.guestPhone}` : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${e.status}`}>{STATUS_LABELS[e.status] ?? e.status}</span>
                  </td>
                  <td>
                    <span className="status-pill">{PRIORITY_LABELS[e.priority] ?? e.priority ?? 'Normal'}</span>
                  </td>
                  <td className="table-cell-muted">
                    {new Date(e.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link href={`/dashboard/agent/leads/${e.id}`} className="btn btn-ghost btn-sm">
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

