import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  new: 'Submitted',
  contacted: 'Agent Contacted',
  qualified: 'Under Review',
  viewing_requested: 'Viewing Requested',
  viewing_scheduled: 'Viewing Scheduled',
  negotiating: 'In Negotiation',
  converted: 'Completed',
  lost: 'Closed',
}

export default async function MyEnquiries() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const { docs } = await payload.find({
    collection: 'enquiries',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: 50,
    depth: 2,
    user,
  })

  return (
    <div className="dashboard">
      <PageHeader
        title="My Enquiries"
        description="All messages and enquiry requests sent to verified agents"
        actions={
          <Link href="/properties" className="btn btn-primary btn-sm">
            Browse Properties
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title="No enquiries sent yet"
          description="When you enquire about a home, your questions and agent replies will be tracked here."
          action={{ href: '/properties', label: 'Explore listings' }}
        />
      ) : (
        <div className="table-responsive">
          <table className="dashboard-data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Reference</th>
                <th>Assigned Agent</th>
                <th>Status</th>
                <th>Date Sent</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((e: any) => {
                const prop = e.property
                const title =
                  typeof prop?.title === 'string'
                    ? prop.title
                    : (prop?.title as any)?.en ?? 'Property'
                return (
                  <tr key={e.id}>
                    <td>
                      <Link href={`/dashboard/customer/enquiries/${e.id}`} className="table-cell-title">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="table-cell-sub">{prop.location.name}</div>
                      )}
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: '0.82rem', color: '#475569' }}>
                        {e.reference ?? `ENQ-${e.id}`}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#0f172a' }}>
                        {e.assignedAgent?.name ?? 'Assigned Agent'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${e.status}`}>{STATUS_LABELS[e.status] ?? e.status}</span>
                    </td>
                    <td className="table-cell-muted">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link href={`/dashboard/customer/enquiries/${e.id}`} className="btn btn-ghost btn-sm">
                        View Thread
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

