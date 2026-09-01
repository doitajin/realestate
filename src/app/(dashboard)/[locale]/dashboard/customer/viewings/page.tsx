import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  pending_confirmation: 'Pending Confirmation',
  confirmed: 'Confirmed',
  rescheduled: 'Rescheduled',
  cancelled: 'Cancelled',
  completed: 'Completed',
  no_show: 'No Show',
}

const STATUS_BADGE: Record<string, string> = {
  requested: 'badge-info',
  pending_confirmation: 'badge-warning',
  confirmed: 'badge-primary',
  rescheduled: 'badge-warning',
  cancelled: 'badge-error',
  completed: 'badge-success',
  no_show: 'badge-error',
}

export default async function MyViewings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const { docs, totalPages } = await payload.find({
    collection: 'viewing-requests',
    where: { customer: { equals: user.id } },
    sort: '-requestedDate',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
  })

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Viewings"
        description="Upcoming and past private property viewings scheduled with agents"
        actions={
          <Link href={lpath("/properties")} className="btn btn-primary btn-sm">
            Book Viewing
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title="No viewings booked yet"
          description="Schedule a private viewing from any property page to inspect the home in person."
          action={{ href: lpath('/properties'), label: 'Explore properties' }}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Scheduled Date & Time</th>
                <th>Assigned Agent</th>
                <th>Status</th>
                <th className="text-right">Action</th>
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
                  <tr key={v.id} className="border-b border-base-300">
                    <td>
                      <Link href={`/dashboard/customer/viewings/${v.id}`} className="font-semibold text-base-content hover:text-primary">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="text-sm text-base-content/70">{prop.location.name}</div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-base-content">
                        {new Date(v.requestedDate).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-sm text-base-content/70">
                        {new Date(v.requestedDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span className="font-medium text-base-content">
                        {v.assignedAgent?.name ?? 'Assigned Agent'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>{STATUS_LABELS[v.status] ?? v.status}</span>
                    </td>
                    <td className="text-right">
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

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/dashboard/customer/viewings"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
