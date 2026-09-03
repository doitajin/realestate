import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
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

export default async function EnquiryDetail({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const enquiry = (await payload
    .findByID({
      collection: 'enquiries',
      id: Number(id),
      depth: 2,
      user,
      // `message`, `guestName` and `guestPhone` are localized. Without an
      // explicit locale Payload falls back to 'en', so Arabic viewers would see
      // English content for those fields.
      locale: locale as any,
    })
    .catch(() => null)) as any

  if (!enquiry || String(enquiry.customer?.id ?? enquiry.customer) !== String(user.id)) {
    notFound()
  }

  const prop = enquiry.property
  const title =
    typeof prop?.title === 'string' ? prop.title : (prop?.title as any)?.en ?? 'Property'

  return (
    <div className="space-y-6">
      <Link href={lpath("/dashboard/customer/enquiries")} className="link text-primary">
        ← Back to enquiries
      </Link>
      <h1 className="text-2xl font-display font-bold text-base-content">{title}</h1>
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body gap-2">
          <div>
            <span className="text-base-content/70">Reference:</span> {enquiry.reference}
          </div>
          <div>
            <span className="text-base-content/70">Status:</span>{' '}
            <span className={`badge badge-sm ${STATUS_BADGE[enquiry.status] ?? 'badge-ghost'}`}>
              {STATUS_LABELS[enquiry.status] ?? enquiry.status}
            </span>
          </div>
          <div>
            <span className="text-base-content/70">Date:</span> {new Date(enquiry.createdAt).toLocaleString()}
          </div>
          <div>
            <span className="text-base-content/70">Preferred contact:</span> {enquiry.preferredContactMethod}
          </div>
          <div>
            <span className="text-base-content/70">Message:</span>
            <p className="mt-1 whitespace-pre-wrap text-base-content">{enquiry.message}</p>
          </div>
          {enquiry.assignedAgent && (
            <div>
              <span className="text-base-content/70">Assigned agent:</span>{' '}
              {typeof enquiry.assignedAgent.name === 'string'
                ? enquiry.assignedAgent.name
                : (enquiry.assignedAgent.name as any)?.en ?? ''}
            </div>
          )}
        </div>
      </div>
      <p className="text-sm text-base-content/70">
        For privacy, internal notes and lead scoring are not shown here.
      </p>
      {prop?.slug && (
        <Link href={`/properties/${prop.slug}`} className="btn btn-primary btn-sm">
          View property
        </Link>
      )}
    </div>
  )
}
