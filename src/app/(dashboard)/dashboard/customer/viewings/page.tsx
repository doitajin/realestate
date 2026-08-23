import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  pending_confirmation: 'Pending Confirmation',
  confirmed: 'Confirmed',
  rescheduled: 'Rescheduled',
  cancelled: 'Cancelled',
  completed: 'Completed',
  no_show: 'No Show',
}

export default async function MyViewings() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const { docs } = await payload.find({
    collection: 'viewing-requests',
    where: { customer: { equals: user.id } },
    sort: '-requestedDate',
    limit: 50,
    depth: 2,
    user,
  })

  return (
    <div className="dashboard">
      <PageHeader
        title="My Viewings"
        description="Upcoming and past private property viewings scheduled with agents"
        actions={
          <Link href="/properties" className="btn btn-primary btn-sm">
            Book Viewing
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title="No viewings booked yet"
          description="Schedule a private viewing from any property page to inspect the home in person."
          action={{ href: '/properties', label: 'Explore properties' }}
        />
      ) : (
        <div className="table-responsive">
          <table className="dashboard-data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Scheduled Date & Time</th>
                <th>Assigned Agent</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((v: any) => {
                const prop = v.property
                const title =
                  typeof prop?.title === 'string'
                    ? prop.title
                    : (prop?.title as any)?.en ?? 'Property'
                return (
                  <tr key={v.id}>
                    <td>
                      <Link href={`/dashboard/customer/viewings/${v.id}`} className="table-cell-title">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="table-cell-sub">{prop.location.name}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>
                        {new Date(v.requestedDate).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                      <div className="table-cell-sub">
                        {new Date(v.requestedDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500, color: '#0f172a' }}>
                        {v.assignedAgent?.name ?? 'Assigned Agent'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${v.status}`}>{STATUS_LABELS[v.status] ?? v.status}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link href={`/dashboard/customer/viewings/${v.id}`} className="btn btn-ghost btn-sm">
                        View Details
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

