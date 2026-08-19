import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'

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
      <div className="section-head">
        <h1>My Properties</h1>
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
            <label>Purpose</label>
            <select name="purpose" defaultValue={purpose} className="select select-bordered select-sm">
              <option value="">All</option>
              <option value="sale">Sale</option>
              <option value="rent">Rent</option>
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
        <p className="muted">No assigned properties.</p>
      ) : (
        <ul className="simple-list card bg-base-100 shadow-sm p-4 divide-y">
          {result.docs.map((p: any) => (
            <li key={p.id} className="flex items-center justify-between py-3">
              <div>
                <Link href={`/properties/${p.slug}`} className="font-semibold">
                  {p.title?.en ?? p.title}
                </Link>
                <div className="muted text-sm">
                  {p.purpose === 'rent' ? 'Rent' : 'Sale'} ·{' '}
                  {p.location?.name ?? '—'} · {formatPrice(p.price, p.currency)}
                  {p.propertyType?.name ? ` · ${p.propertyType.name}` : ''}
                </div>
              </div>
              <div className="text-right">
                <span className="status-pill">{STATUS_LABELS[p.status] ?? p.status}</span>
                <div className="muted text-xs mt-1">
                  Updated {new Date(p.updatedAt).toLocaleDateString('en-GB')}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
