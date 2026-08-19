import { authenticate } from '../../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'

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

export default async function EnquiryDetail({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const enquiry = (await payload
    .findByID({
      collection: 'enquiries',
      id: Number(id),
      depth: 2,
      user,
    })
    .catch(() => null)) as any

  if (!enquiry || String(enquiry.customer?.id ?? enquiry.customer) !== String(user.id)) {
    notFound()
  }

  const prop = enquiry.property
  const title =
    typeof prop?.title === 'string' ? prop.title : (prop?.title as any)?.en ?? 'Property'

  return (
    <div className="dashboard">
      <Link href="/dashboard/customer/enquiries" className="link">← Back to enquiries</Link>
      <h1>{title}</h1>
      <div className="card bg-base-100 shadow-sm p-4 mt-3 grid gap-2">
        <div>
          <span className="muted">Reference:</span> {enquiry.reference}
        </div>
        <div>
          <span className="muted">Status:</span>{' '}
          <span className={`badge ${enquiry.status}`}>
            {STATUS_LABELS[enquiry.status] ?? enquiry.status}
          </span>
        </div>
        <div>
          <span className="muted">Date:</span> {new Date(enquiry.createdAt).toLocaleString()}
        </div>
        <div>
          <span className="muted">Preferred contact:</span> {enquiry.preferredContactMethod}
        </div>
        <div>
          <span className="muted">Message:</span>
          <p className="whitespace-pre-wrap mt-1">{enquiry.message}</p>
        </div>
        {enquiry.assignedAgent && (
          <div>
            <span className="muted">Assigned agent:</span>{' '}
            {typeof enquiry.assignedAgent.name === 'string'
              ? enquiry.assignedAgent.name
              : (enquiry.assignedAgent.name as any)?.en ?? ''}
          </div>
        )}
      </div>
      <p className="muted text-sm mt-3">
        For privacy, internal notes and lead scoring are not shown here.
      </p>
      {prop?.slug && (
        <Link href={`/properties/${prop.slug}`} className="btn btn-primary btn-sm mt-3">
          View property
        </Link>
      )}
    </div>
  )
}
