import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  viewing_requested: 'Viewing Requested',
  viewing_scheduled: 'Viewing Scheduled',
  negotiating: 'Negotiating',
  converted: 'Converted',
  lost: 'Lost',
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
      <h1>My Enquiries</h1>
      {docs.length === 0 ? (
        <p className="muted">You haven&apos;t made any enquiries yet.</p>
      ) : (
        <ul className="simple-list">
          {docs.map((e: any) => {
            const prop = e.property
            const title =
              typeof prop?.title === 'string'
                ? prop.title
                : (prop?.title as any)?.en ?? 'Property'
            return (
              <li key={e.id} className="card bg-base-100 shadow-sm p-4 flex justify-between items-center">
                <div>
                  <Link href={`/dashboard/customer/enquiries/${e.id}`} className="font-semibold">
                    {title}
                  </Link>
                  <div className="muted text-sm">
                    Ref {e.reference} · {new Date(e.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span className={`badge ${e.status}`}>{STATUS_LABELS[e.status] ?? e.status}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
