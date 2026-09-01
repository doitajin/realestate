import { authenticate } from '@/lib/auth'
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

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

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

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
}

export default async function MyEnquiries({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  await loadCurrencyConfig()
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const { docs, totalPages } = await payload.find({
    collection: 'enquiries',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
  })

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Enquiries"
        description="All messages and enquiry requests sent to verified agents"
        actions={
          <Link href={lpath("/properties")} className="btn btn-primary btn-sm">
            Browse Properties
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title="No enquiries sent yet"
          description="When you enquire about a home, your questions and agent replies will be tracked here."
          action={{ href: lpath('/properties'), label: 'Explore listings' }}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Reference</th>
                <th>Assigned Agent</th>
                <th>Status</th>
                <th>Date Sent</th>
                <th className="text-right">Action</th>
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
                  <tr key={e.id} className="border-b border-base-300">
                    <td>
                      <Link href={`/dashboard/customer/enquiries/${e.id}`} className="font-semibold text-base-content hover:text-primary">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="text-sm text-base-content/70">{prop.location.name}</div>
                      )}
                    </td>
                    <td>
                      <span className="font-mono text-sm text-base-content/70">
                        {e.reference ?? `ENQ-${e.id}`}
                      </span>
                    </td>
                    <td>
                      <span className="font-semibold text-base-content">
                        {e.assignedAgent?.name ?? 'Assigned Agent'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>{STATUS_LABELS[e.status] ?? e.status}</span>
                    </td>
                    <td className="text-base-content/70">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </td>
                    <td className="text-right">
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

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/customer/enquiries"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
