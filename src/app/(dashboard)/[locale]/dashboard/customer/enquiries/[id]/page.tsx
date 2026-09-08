import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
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
  new: 'text-info',
  contacted: 'text-warning',
  qualified: 'text-warning',
  viewing_requested: 'text-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'text-success',
  lost: 'text-error',
}

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

const CONTACT_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  whatsapp: 'WhatsApp',
}

const TYPE_LABELS: Record<string, string> = {
  general: 'General Inquiry',
  brochure_download: 'Brochure Download',
  site_visit: 'Site Visit / Tour',
  investment_consultation: 'Investment Consultation',
}

const UNIT_LABELS: Record<string, string> = {
  any: 'Any / All Layouts',
  '1bed': '1 Bedroom',
  '2bed': '2 Bedrooms',
  '3bed+': '3+ Bedrooms / Penthouse',
  villa: 'Villa / Townhouse',
  investment: 'Full Floor / Investor Package',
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
    typeof prop?.title === 'string'
      ? prop.title
      : pickLocalized((prop?.title as any) ?? null, locale) || TYPE_LABELS[enquiry.enquiryType] || 'Enquiry'

  const agent = enquiry.assignedAgent
  const agentName =
    typeof agent?.name === 'string'
      ? agent.name
      : pickLocalized((agent?.name as any) ?? null, locale) || ''

  return (
    <div className="dash-content">
      <Link href={lpath('/dashboard/customer/enquiries')} className="link link-hover text-primary">
        ← Back to enquiries
      </Link>

      <div className="dash-page-head">
        <h1 className="dash-page-title">{title}</h1>
        <span className={`badge badge-sm ${STATUS_BADGE[enquiry.status] ?? 'badge-ghost'}`}>
          {STATUS_LABELS[enquiry.status] ?? enquiry.status}
        </span>
      </div>

      <div className="dash-def">
        <div>
          <div className="dash-kv-label">Reference</div>
          <div className="dash-kv-value font-mono text-sm">{enquiry.reference ?? `ENQ-${enquiry.id}`}</div>
        </div>
        <div>
          <div className="dash-kv-label">Submitted</div>
          <div className="dash-kv-value">{new Date(enquiry.createdAt).toLocaleString()}</div>
        </div>
        {enquiry.enquiryType && (
          <div>
            <div className="dash-kv-label">Type</div>
            <div className="dash-kv-value">{TYPE_LABELS[enquiry.enquiryType] ?? enquiry.enquiryType}</div>
          </div>
        )}
        {enquiry.preferredContactMethod && (
          <div>
            <div className="dash-kv-label">Preferred contact</div>
            <div className="dash-kv-value">
              {CONTACT_LABELS[enquiry.preferredContactMethod] ?? enquiry.preferredContactMethod}
            </div>
          </div>
        )}
        {enquiry.unitInterest && enquiry.unitInterest !== 'any' && (
          <div>
            <div className="dash-kv-label">Interested in</div>
            <div className="dash-kv-value">{UNIT_LABELS[enquiry.unitInterest] ?? enquiry.unitInterest}</div>
          </div>
        )}
        {enquiry.priority && (
          <div>
            <div className="dash-kv-label">Priority</div>
            <div className="dash-kv-value">{PRIORITY_LABELS[enquiry.priority] ?? enquiry.priority}</div>
          </div>
        )}
      </div>

      <section>
        <div className="dash-section-head">
          <h2 className="dash-section-title">Your message</h2>
        </div>
        <div className="dash-message">{enquiry.message}</div>
      </section>

      {agent && (
        <section>
          <div className="dash-section-head">
            <h2 className="dash-section-title">Assigned agent</h2>
          </div>
          <div className="card dash-panel">
            <div className="card-body items-center gap-3 text-center sm:flex-row sm:text-left">
              <div className="dash-user-avatar">
                {agent.avatarUrl ? (
                  <img src={agent.avatarUrl} alt={agentName} />
                ) : (
                  <span>{(agentName || '?').slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-base-content">{agentName}</div>
                {agent.email && <div className="dash-list-meta">{agent.email}</div>}
                {agent.phone && <div className="dash-list-meta">{agent.phone}</div>}
              </div>
            </div>
          </div>
        </section>
      )}

      <p className="dash-list-meta">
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
