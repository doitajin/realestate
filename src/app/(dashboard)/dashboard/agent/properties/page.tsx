import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { SubmitPropertyButton } from '@/components/agent/SubmitPropertyButton'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'Pending Review',
  approved: 'Approved',
  published: 'Published',
  reserved: 'Reserved',
  sold: 'Sold',
  rented: 'Rented',
  expired: 'Expired',
  rejected: 'Rejected',
  archived: 'Archived',
}

export default async function AgentPropertiesPage({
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
  const purpose = typeof sp.purpose === 'string' ? sp.purpose : ''

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (purpose) where.purpose = { equals: purpose }

  const result = await payload
    .find({ collection: 'properties', where, depth: 1, limit: 50, sort: '-updatedAt', user })
    .catch(() => ({ docs: [] as any[], totalDocs: 0 }))

  return (
    <div className="dashboard">
      <PageHeader
        title="My Properties"
        description={`${result.totalDocs} assigned property listings`}
        actions={
          <Link href="/admin/collections/properties/create" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
            + New Listing
          </Link>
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
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Purpose</label>
            <select name="purpose" defaultValue={purpose} className="select" style={{ width: '100%', height: '38px' }}>
              <option value="">All Purposes</option>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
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
          title="No properties assigned"
          description="You currently have no properties assigned under this filter."
        />
      ) : (
        <div className="table-responsive">
          <table className="dashboard-data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Type & Purpose</th>
                <th>Location</th>
                <th>Price</th>
                <th>Status</th>
                <th>Updated</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/properties/${p.slug}`} className="table-cell-title">
                      {p.title?.en ?? p.title}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      {p.purpose === 'rent' ? 'For Rent' : 'For Sale'}
                    </div>
                    {p.propertyType?.name && (
                      <div className="table-cell-sub">{p.propertyType.name}</div>
                    )}
                  </td>
                  <td className="table-cell-muted">
                    {p.location?.name?.en ?? p.location?.name ?? '—'}
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {formatPrice(p.price, p.currency)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${p.status}`}>{STATUS_LABELS[p.status] ?? p.status}</span>
                  </td>
                  <td className="table-cell-muted">
                    {new Date(p.updatedAt).toLocaleDateString('en-GB')}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <Link href={`/properties/${p.slug}`} className="btn btn-ghost btn-sm">
                        View
                      </Link>
                      <a href={`/admin/collections/properties/${p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                        Edit ↗
                      </a>
                      {(p.status === 'draft' || p.status === 'rejected') && (
                        <SubmitPropertyButton id={p.id} />
                      )}
                    </div>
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

