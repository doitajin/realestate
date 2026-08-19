import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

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
      <h1>My Viewings</h1>
      {docs.length === 0 ? (
        <p className="muted">You haven&apos;t booked any viewings yet.</p>
      ) : (
        <ul className="simple-list">
          {docs.map((v: any) => {
            const prop = v.property
            const title =
              typeof prop?.title === 'string'
                ? prop.title
                : (prop?.title as any)?.en ?? 'Property'
            return (
              <li
                key={v.id}
                className="card bg-base-100 shadow-sm p-4 flex justify-between items-center"
              >
                <div>
                  <Link href={`/dashboard/customer/viewings/${v.id}`} className="font-semibold">
                    {title}
                  </Link>
                  <div className="muted text-sm">
                    {new Date(v.requestedDate).toLocaleString()}
                  </div>
                </div>
                <span className={`badge ${v.status}`}>{STATUS_LABELS[v.status] ?? v.status}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
