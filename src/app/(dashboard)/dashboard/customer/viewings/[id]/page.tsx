import { authenticate } from '../../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ViewingActions } from '@/components/ViewingActions'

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

export default async function ViewingDetail({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const viewing = (await payload
    .findByID({
      collection: 'viewing-requests',
      id: Number(id),
      depth: 2,
      user,
    })
    .catch(() => null)) as any

  if (!viewing || String(viewing.customer?.id ?? viewing.customer) !== String(user.id)) {
    notFound()
  }

  const prop = viewing.property
  const title =
    typeof prop?.title === 'string' ? prop.title : (prop?.title as any)?.en ?? 'Property'
  const date = new Date(viewing.requestedDate)

  return (
    <div className="dashboard">
      <Link href="/dashboard/customer/viewings" className="link">
        ← Back to viewings
      </Link>
      <h1>{title}</h1>
      <div className="card bg-base-100 shadow-sm p-4 mt-3 grid gap-2">
        <div>
          <span className="muted">Reference:</span> {viewing.reference}
        </div>
        <div>
          <span className="muted">Status:</span>{' '}
          <span className={`badge ${viewing.status}`}>
            {STATUS_LABELS[viewing.status] ?? viewing.status}
          </span>
        </div>
        <div>
          <span className="muted">Date &amp; time:</span> {date.toLocaleString()}
        </div>
        {viewing.customerNotes && (
          <div>
            <span className="muted">Your notes:</span>
            <p className="whitespace-pre-wrap mt-1">{viewing.customerNotes}</p>
          </div>
        )}
        <div>
          <span className="muted">Location:</span> {prop?.location?.name?.en ?? prop?.location?.name ?? '—'}
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm p-4 mt-4 max-w-sm">
        <h2 className="text-lg font-semibold mb-2">Manage</h2>
        <ViewingActions viewingId={Number(viewing.id)} status={viewing.status} />
      </div>

      {prop?.slug && (
        <Link href={`/properties/${prop.slug}`} className="btn btn-primary btn-sm mt-4">
          View property
        </Link>
      )}
    </div>
  )
}
