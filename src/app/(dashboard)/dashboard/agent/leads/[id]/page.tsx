import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LeadStatusSelect } from '@/components/agent/LeadStatusSelect'
import { AddActivityForm } from '@/components/agent/AddActivityForm'
import { formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  qualified: 'Qualified',
  viewing_requested: 'Viewing Requested',
  viewing_scheduled: 'Viewing Scheduled',
  negotiating: 'Negotiating',
  converted: 'Converted',
  lost: 'Lost',
}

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

async function getLead(payload: any, user: any, id: number) {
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
    })
    .then((r: any) => r.docs[0] ?? null)
    .catch(() => null)
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const { id } = await params
  const leadId = Number(id)
  if (!leadId) redirect('/dashboard/agent/leads')

  const lead = await getLead(payload, user, leadId)
  if (!lead) {
    return (
      <div className="dashboard">
        <h1>Lead not found</h1>
        <p className="muted">
          This lead may not be assigned to you.{' '}
          <Link href="/dashboard/agent/leads">Back to My Leads</Link>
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
      })
      .catch(() => ({ docs: [] as any[] })),
  ])

  const customer = lead.customer ?? null

  return (
    <div className="dashboard">
      <div className="section-head">
        <h1>{lead.reference ?? `Lead #${lead.id}`}</h1>
        <Link href="/dashboard/agent/leads" className="btn btn-ghost btn-sm">
          ← Back
        </Link>
      </div>

      <div className="dashboard-section card bg-base-100 shadow p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2>Status</h2>
            <LeadStatusSelect leadId={lead.id} current={lead.status} />
          </div>
          <div className="muted">
            Priority: <span className="status-pill">{lead.priority}</span>
          </div>
        </div>

        <h2 className="mt-4">Customer</h2>
        <p>
          <strong>{customer?.name ?? lead.guestName ?? 'Unknown'}</strong>
        </p>
        <p className="muted">
          {customer?.email ?? lead.guestEmail ?? '—'} {customer?.phone ?? lead.guestPhone ? `· ${customer?.phone ?? lead.guestPhone}` : ''}
        </p>

        <h2 className="mt-4">Interested property</h2>
        <p>
          {lead.property?.title?.en ?? lead.property?.title ?? '—'}{' '}
          {lead.property?.price ? `· ${formatPrice(lead.property.price, lead.property.currency)}` : ''}
        </p>

        <h2 className="mt-4">Requirements</h2>
        <p className="muted">{lead.message || '—'}</p>

        <h2 className="mt-4">Internal notes</h2>
        <p className="muted">{lead.internalNotes || '—'}</p>
      </div>

      <div className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <div className="section-head">
          <h2>Activity timeline</h2>
          <AddActivityForm leadId={lead.id} />
        </div>
        {activities.docs.length === 0 ? (
          <p className="muted">No activities yet.</p>
        ) : (
          <ul className="simple-list">
            {activities.docs.map((a: any) => (
              <li key={a.id} className="py-2 border-b border-base-300">
                <div className="font-semibold">
                  <span className="status-pill">{ACTIVITY_LABELS[a.type] ?? a.type}</span> {a.summary}
                </div>
                <div className="muted text-sm">
                  {new Date(a.createdAt).toLocaleString('en-GB')}
                  {a.outcome ? ` · outcome: ${a.outcome}` : ''}
                  {a.nextAction ? ` · next: ${a.nextAction}` : ''}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Follow-ups</h2>
        {followUps.docs.length === 0 ? (
          <p className="muted">None.</p>
        ) : (
          <ul className="simple-list">
            {followUps.docs.map((f: any) => (
              <li key={f.id} className="py-2 border-b border-base-300">
                <div className="font-semibold">{f.title}</div>
                <div className="muted text-sm">
                  {f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-GB') : ''}{' '}
                  {f.dueTime ? `· ${f.dueTime}` : ''} · <span className="status-pill">{f.status}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Viewings</h2>
        {viewings.docs.length === 0 ? (
          <p className="muted">No viewing requests for this property.</p>
        ) : (
          <ul className="simple-list">
            {viewings.docs.map((v: any) => (
              <li key={v.id} className="py-2 border-b border-base-300">
                <div className="font-semibold">
                  {v.customer?.name ?? 'Customer'} — <span className="status-pill">{v.status}</span>
                </div>
                <div className="muted text-sm">
                  {v.requestedDate ? new Date(v.requestedDate).toLocaleString('en-GB') : ''}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
