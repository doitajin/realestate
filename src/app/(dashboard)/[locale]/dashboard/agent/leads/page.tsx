import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { Pagination } from '@/components/Pagination'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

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

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  assigned: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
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
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const priority = typeof sp.priority === 'string' ? sp.priority : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (priority) where.priority = { equals: priority }

  const result = await payload
    .find({ collection: 'enquiries', where, depth: 1, limit: PAGE_SIZE, page, sort: '-createdAt', user })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Leads"
        description={`${result.totalDocs} assigned client enquiries and leads`}
        actions={
          <ExportBar
            filename="my-leads-export"
            title={`${brand} — My Leads`}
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
              <legend className="fieldset-legend">Priority</legend>
              <select name="priority" defaultValue={priority} className="select select-bordered w-full">
                <option value="">All Priorities</option>
                {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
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
          title="No leads found"
          description="No leads matched your selected filter criteria."
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Lead / Ref</th>
                <th>Property</th>
                <th>Client / Contact</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((e: any) => (
                <tr key={e.id} className="border-b border-base-300">
                  <td>
                    <Link href={`/dashboard/agent/leads/${e.id}`} className="font-semibold text-base-content hover:text-primary">
                      {e.reference ?? `Lead #${e.id}`}
                    </Link>
                  </td>
                  <td>
                    <span className="font-semibold text-base-content">
                      {e.property?.title?.en ?? e.property?.title ?? 'General Enquiry'}
                    </span>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">
                      {e.customer?.name ?? e.guestName ?? 'Guest'}
                    </div>
                    {(e.customer?.email || e.guestEmail || e.customer?.phone || e.guestPhone) && (
                      <div className="text-sm text-base-content/70">
                        {e.customer?.email ?? e.guestEmail ?? ''}
                        {(e.customer?.phone || e.guestPhone) ? ` · ${e.customer?.phone ?? e.guestPhone}` : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>{STATUS_LABELS[e.status] ?? e.status}</span>
                  </td>
                  <td>
                    <span className="badge badge-sm badge-ghost">{PRIORITY_LABELS[e.priority] ?? e.priority ?? 'Normal'}</span>
                  </td>
                  <td className="text-base-content/70">
                    {new Date(e.createdAt).toLocaleDateString()}
                  </td>
                  <td className="text-right">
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

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath="/dashboard/agent/leads"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
