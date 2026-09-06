import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'
import { LeadStatusSelect } from '@/components/agent/LeadStatusSelect'
import { AddActivityForm } from '@/components/agent/AddActivityForm'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

export const dynamic = 'force-dynamic'

const ACTIVITY_LABELS: Record<string, string> = {
  call: 'Call',
  whatsapp: 'WhatsApp',
  email: 'Email',
  meeting: 'Meeting',
  note: 'Note',
  viewing: 'Viewing',
  follow_up: 'Follow-up',
  status_change: 'Status Change',
}

async function getLead(payload: any, user: any, id: number, locale: string) {
  const isAdmin = user.role === 'admin' || user.role === 'super_admin'
  const where: any = isAdmin
    ? { id: { equals: id } }
    : { and: [{ id: { equals: id } }, { assignedAgent: { equals: user.id } }] }
  return payload
    .find({
      collection: 'enquiries',
      where,
      depth: 2,
      limit: 1,
      user,
      // `message`, `guestName`, `guestPhone` and `internalNotes` are localized.
      // Without an explicit locale Payload falls back to 'en', so an Arabic
      // agent would see English content for those fields. `fallbackLocale: 'en'`
      // is configured, so a missing 'ar' row still degrades to English.
      locale: locale as any,
    })
    .then((r: any) => r.docs[0] ?? null)
    .catch(() => null)
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const { id } = await params
  const leadId = Number(id)
  if (!leadId) redirect(lpath('/dashboard/agent/leads'))

  const lead = await getLead(payload, user, leadId, locale)
  if (!lead) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-base-content">Lead not found</h1>
        <p className="text-base-content/70">
          This lead may not be assigned to you.{' '}
          <Link href={lpath("/dashboard/agent/leads")} className="link text-primary">
            Back to My Leads
          </Link>
        </p>
      </div>
    )
  }

  const [activities, followUps, viewings] = await Promise.all([
    payload
      .find({
        collection: 'lead-activities',
        where: { lead: { equals: leadId } },
        sort: '-createdAt',
        limit: 50,
        depth: 0,
        user,
        // summary / notes / nextAction are localized
        locale: locale as any,
      })
      .catch(() => ({ docs: [] as any[] })),
    payload
      .find({
        collection: 'follow-ups',
        where: { lead: { equals: leadId } },
        sort: 'dueDate',
        limit: 50,
        depth: 0,
        user,
        // title / notes / dueTime are localized
        locale: locale as any,
      })
      .catch(() => ({ docs: [] as any[] })),
    payload
      .find({
        collection: 'viewing-requests',
        where: { property: { equals: Number(lead.property?.id ?? lead.property) } },
        sort: '-requestedDate',
        limit: 50,
        depth: 1,
        user,
        // customerNotes / customerFeedback / internalNotes / nextAction are localized
        locale: locale as any,
      })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const customer = lead.customer ?? null

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-base-content">{lead.reference ?? `Lead #${lead.id}`}</h1>
        <Link href={lpath("/dashboard/agent/leads")} className="btn btn-ghost btn-sm">
          ← Back
        </Link>
      </div>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-semibold text-base-content">Status</h2>
              <div className="mt-2">
                <LeadStatusSelect leadId={lead.id} current={lead.status} />
              </div>
            </div>
            <div className="text-base-content/70">
              Priority: <span className="badge badge-sm badge-ghost">{lead.priority}</span>
            </div>
          </div>

          <h2 className="text-lg font-display font-semibold text-base-content">Customer</h2>
          <p>
            <strong className="text-base-content">{customer?.name ?? lead.guestName ?? 'Unknown'}</strong>
          </p>
          <p className="text-base-content/70">
            {customer?.email ?? lead.guestEmail ?? '—'}{' '}
            {customer?.phone ?? lead.guestPhone ? `· ${customer?.phone ?? lead.guestPhone}` : ''}
          </p>

          <h2 className="text-lg font-display font-semibold text-base-content">Interested property</h2>
          <p className="text-base-content">
            {pickLocalized(lead.property?.title, locale) || '—'}{' '}
            {lead.property?.price ? `· ${formatPrice(lead.property.price, lead.property.currency)}` : ''}
          </p>

          <h2 className="text-lg font-display font-semibold text-base-content">Requirements</h2>
          <p className="text-base-content/70">{lead.message || '—'}</p>

          <h2 className="text-lg font-display font-semibold text-base-content">Internal notes</h2>
          <p className="text-base-content/70">{lead.internalNotes || '—'}</p>
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-display font-semibold text-base-content">Activity timeline</h2>
            <AddActivityForm leadId={lead.id} />
          </div>
          {activities.docs.length === 0 ? (
            <p className="text-base-content/70">No activities yet.</p>
          ) : (
            <ul className="list">
              {activities.docs.map((a: any) => (
                <li key={a.id} className="list-row">
                  <div className="min-w-0">
                    <div className="font-semibold text-base-content">
                      <span className="badge badge-sm badge-ghost">{ACTIVITY_LABELS[a.type] ?? a.type}</span> {a.summary}
                    </div>
                    <div className="text-sm text-base-content/70">
                      {new Date(a.createdAt).toLocaleString('en-GB')}
                      {a.outcome ? ` · outcome: ${a.outcome}` : ''}
                      {a.nextAction ? ` · next: ${a.nextAction}` : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <h2 className="text-lg font-display font-semibold text-base-content">Follow-ups</h2>
          {followUps.docs.length === 0 ? (
            <p className="text-base-content/70">None.</p>
          ) : (
            <ul className="list">
              {followUps.docs.map((f: any) => (
                <li key={f.id} className="list-row">
                  <div className="min-w-0">
                    <div className="font-semibold text-base-content">{f.title}</div>
                    <div className="text-sm text-base-content/70">
                      {f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-GB') : ''}{' '}
                      {f.dueTime ? `· ${f.dueTime}` : ''} · <span className="badge badge-sm badge-ghost">{f.status}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <h2 className="text-lg font-display font-semibold text-base-content">Viewings</h2>
          {viewings.docs.length === 0 ? (
            <p className="text-base-content/70">No viewing requests for this property.</p>
          ) : (
            <ul className="list">
              {viewings.docs.map((v: any) => (
                <li key={v.id} className="list-row">
                  <div className="min-w-0">
                    <div className="font-semibold text-base-content">
                      {v.customer?.name ?? 'Customer'} — <span className="badge badge-sm badge-ghost">{v.status}</span>
                    </div>
                    <div className="text-sm text-base-content/70">
                      {v.requestedDate ? new Date(v.requestedDate).toLocaleString('en-GB') : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
