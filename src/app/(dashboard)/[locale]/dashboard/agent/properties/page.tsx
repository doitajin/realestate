import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { SubmitPropertyButton } from '@/components/agent/SubmitPropertyButton'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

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

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-ghost',
  pending_review: 'badge-warning',
  approved: 'badge-info',
  published: 'badge-success',
  reserved: 'badge-primary',
  sold: 'badge-secondary',
  rented: 'badge-secondary',
  expired: 'badge-ghost',
  rejected: 'badge-error',
  archived: 'badge-ghost',
}

export default async function AgentPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const purpose = typeof sp.purpose === 'string' ? sp.purpose : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (purpose) where.purpose = { equals: purpose }

  const result = await payload
    .find({ collection: 'properties', where, depth: 1, limit: PAGE_SIZE, page, sort: '-updatedAt', user })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Properties"
        description={`${result.totalDocs} assigned property listings`}
        actions={
          <Link href="/admin/collections/properties/create" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
            + New Listing
          </Link>
        }
      />

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <form method="get" className="flex flex-wrap items-end gap-4">
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">Status</legend>
              <select name="status" defaultValue={status} className="select select-bordered w-full">
                <option value="">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">Purpose</legend>
              <select name="purpose" defaultValue={purpose} className="select select-bordered w-full">
                <option value="">All Purposes</option>
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </fieldset>
            <button type="submit" className="btn btn-primary">
              Filter
            </button>
          </form>
        </div>
      </section>

      {result.totalDocs === 0 ? (
        <EmptyState
          title="No properties assigned"
          description="You currently have no properties assigned under this filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Type & Purpose</th>
                <th>Location</th>
                <th>Price</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((p: any) => (
                <tr key={p.id} className="border-b border-base-300">
                  <td>
                    <Link href={`/properties/${p.slug}`} className="font-semibold text-base-content hover:text-primary">
                      {p.title?.en ?? p.title}
                    </Link>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">
                      {p.purpose === 'rent' ? 'For Rent' : 'For Sale'}
                    </div>
                    {p.propertyType?.name && (
                      <div className="text-sm text-base-content/70">{p.propertyType.name}</div>
                    )}
                  </td>
                  <td className="text-base-content/70">
                    {p.location?.name?.en ?? p.location?.name ?? '—'}
                  </td>
                  <td>
                    <span className="font-bold text-primary">
                      {formatPrice(p.price, p.currency)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-sm ${STATUS_BADGE[p.status] ?? 'badge-ghost'}`}>{STATUS_LABELS[p.status] ?? p.status}</span>
                  </td>
                  <td className="text-base-content/70">
                    {new Date(p.updatedAt).toLocaleDateString('en-GB')}
                  </td>
                  <td className="text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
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

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath="/dashboard/agent/properties"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
