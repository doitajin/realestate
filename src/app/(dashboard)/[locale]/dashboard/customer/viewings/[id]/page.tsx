import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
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

const STATUS_BADGE: Record<string, string> = {
  requested: 'text-info',
  pending_confirmation: 'text-warning',
  confirmed: 'badge-primary',
  rescheduled: 'text-warning',
  cancelled: 'text-error',
  completed: 'text-success',
  no_show: 'text-error',
}

export default async function ViewingDetail({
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

  const viewing = (await payload
    .findByID({
      collection: 'viewing-requests',
      id: Number(id),
      depth: 2,
      user,
      // `customerNotes` / `customerFeedback` / `internalNotes` / `nextAction`
      // are localized, and the joined property's title + location name are too.
      // Without an explicit locale Payload falls back to 'en'.
      locale: locale as any,
    })
    .catch(() => null)) as any

  if (!viewing || String(viewing.customer?.id ?? viewing.customer) !== String(user.id)) {
    notFound()
  }

  const prop = viewing.property
  const title = pickLocalized(prop?.title, locale) || 'Property'
  const date = new Date(viewing.requestedDate)

  return (
    <div className="dash-content">
      <Link href={lpath("/dashboard/customer/viewings")} className="link text-primary">
        ← Back to viewings
      </Link>
      <h1 className="dash-page-title">{title}</h1>
      <div className="card dash-panel">
        <div className="card-body gap-2">
          <div>
            <span className="text-base-content/70">Reference:</span> {viewing.reference}
          </div>
          <div>
            <span className="text-base-content/70">Status:</span>{' '}
            <span className={`badge badge-sm ${STATUS_BADGE[viewing.status] ?? 'badge-ghost'}`}>
              {STATUS_LABELS[viewing.status] ?? viewing.status}
            </span>
          </div>
          <div>
            <span className="text-base-content/70">Date &amp; time:</span> {date.toLocaleString()}
          </div>
          {viewing.customerNotes && (
            <div>
              <span className="text-base-content/70">Your notes:</span>
              <p className="mt-1 whitespace-pre-wrap text-base-content">{viewing.customerNotes}</p>
            </div>
          )}
          <div>
            <span className="text-base-content/70">Location:</span>{' '}
            {pickLocalized(prop?.location?.name, locale) || '—'}
          </div>
        </div>
      </div>

      <div className="card dash-panel max-w-sm">
        <div className="card-body">
          <h2 className="mb-2 text-lg font-display font-semibold text-base-content">Manage</h2>
          <ViewingActions viewingId={Number(viewing.id)} status={viewing.status} />
        </div>
      </div>

      {prop?.slug && (
        <Link href={`/properties/${prop.slug}`} className="btn btn-primary btn-sm">
          View property
        </Link>
      )}
    </div>
  )
}
