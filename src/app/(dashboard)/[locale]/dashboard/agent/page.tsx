import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { ReviewProperty } from '@/components/ReviewProperty'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { EmptyState } from '@/components/EmptyState'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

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

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  assigned: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
  pending_review: 'badge-warning',
  rejected: 'badge-error',
  published: 'badge-success',
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export default async function AgentDashboard() {
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin')) {
    redirect(lpath('/login'))
  }

  const isAdmin = user.role === 'admin' || user.role === 'super_admin'
  const today = startOfToday()

  const [properties, leads, viewings, followUps, pending] = await Promise.all([
    payload
      .find({ collection: 'properties', where: { assignedAgent: { equals: user.id } }, depth: 1, limit: 20, user })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, depth: 1, limit: 50, user })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({
        collection: 'viewing-requests',
        where: { assignedAgent: { equals: user.id } },
        depth: 1,
        limit: 50,
        user,
      })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({ collection: 'follow-ups', where: { agent: { equals: user.id } }, depth: 0, limit: 200, user })
      .catch(() => ({ docs: [] as any[] })),
    isAdmin
      ? payload.find({
          collection: 'properties',
          where: { status: { in: ['pending_review', 'rejected'] } },
          depth: 1,
          limit: 20,
        })
      : Promise.resolve({ docs: [] as any[], totalDocs: 0 }),
  ])

  const allLeads = leads.docs
  const newLeads = allLeads.filter((l: any) => l.status === 'new').length
  const uncontacted = allLeads.filter((l: any) => l.status === 'new').length
  const openLeads = allLeads.filter((l: any) => !['converted', 'lost'].includes(l.status)).length

  const todaysFollowUps = followUps.docs.filter(
    (f: any) => f.dueDate && new Date(f.dueDate).getTime() >= today && new Date(f.dueDate).getTime() < today + 86400000,
  )
  const todaysViewings = viewings.docs.filter(
    (v: any) => v.requestedDate && new Date(v.requestedDate).getTime() >= today && new Date(v.requestedDate).getTime() < today + 86400000,
  )
  const upcomingViewings = viewings.docs.filter(
    (v: any) => v.requestedDate && new Date(v.requestedDate).getTime() >= today + 86400000,
  )
  const overdueFollowUps = followUps.docs.filter(
    (f: any) => f.status === 'pending' && f.dueDate && new Date(f.dueDate).getTime() < today,
  )

  const queue = [
    { label: 'New Leads', value: newLeads, href: lpath('/dashboard/agent/leads?status=new'), accent: newLeads > 0 ? 'warn' : undefined },
    { label: 'Uncontacted Leads', value: uncontacted, href: lpath('/dashboard/agent/leads?status=new') },
    { label: 'Open Leads', value: openLeads, href: lpath('/dashboard/agent/leads') },
    { label: "Today's Follow-ups", value: todaysFollowUps.length, href: lpath('/dashboard/agent/follow-ups'), accent: 'info' },
    { label: "Today's Viewings", value: todaysViewings.length, href: lpath('/dashboard/agent/calendar'), accent: 'info' },
    { label: 'Upcoming Viewings', value: upcomingViewings.length, href: lpath('/dashboard/agent/calendar') },
    { label: 'Overdue Follow-ups', value: overdueFollowUps.length, href: lpath('/dashboard/agent/follow-ups'), accent: overdueFollowUps.length > 0 ? 'alert' : undefined },
    { label: 'Assigned Properties', value: properties.totalDocs, href: lpath('/dashboard/agent/properties') },
  ]

  const title = isAdmin ? 'Admin Dashboard' : 'Agent Dashboard'

  return (
    <div className="space-y-8">
      <PageHeader title={title} description={`Welcome, ${user.name}. Here is your work queue for today.`} />

      <StatGrid>
        {queue.map((q) => (
          <StatCard key={q.label} label={q.label} value={q.value} href={q.href} accent={q.accent as any} />
        ))}
      </StatGrid>

      {isAdmin && (
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-display font-semibold text-base-content">Property Approval ({pending.totalDocs})</h2>
          </div>
          {pending.totalDocs === 0 ? (
            <EmptyState title="Nothing to review" description="No properties are awaiting review right now." />
          ) : (
            <ul className="list bg-base-100 rounded-box shadow-sm">
              {pending.docs.map((p: any) => (
                <li key={p.id} className="list-row items-center">
                  <div className="min-w-0">
                    <strong className="text-base-content">{p.title?.en ?? p.title}</strong>{' '}
                    <span className={`badge badge-sm ${STATUS_BADGE[p.status] ?? 'badge-ghost'}`}>{p.status}</span>
                    <div className="text-sm text-base-content/70">
                      {p.price ? formatPrice(p.price, p.currency) : ''} ·{' '}
                      {p.assignedAgent?.name ?? 'No agent'}
                    </div>
                    {p.status === 'rejected' && p.rejectionReason && (
                      <div className="text-sm text-base-content/70">Reason: {p.rejectionReason}</div>
                    )}
                  </div>
                  <ReviewProperty id={p.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Today&apos;s Follow-ups ({todaysFollowUps.length})</h2>
          <Link href={lpath("/dashboard/agent/follow-ups")} className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>
        {todaysFollowUps.length === 0 ? (
          <EmptyState title="Nothing due today" description="You have no follow-ups scheduled for today." />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {todaysFollowUps.slice(0, 8).map((f: any) => (
              <li key={f.id} className="list-row">
                <span className="font-semibold text-base-content">{f.title}</span>
                <span className="text-sm text-base-content/70">
                  {' '}
                  {f.dueTime ? `· ${f.dueTime}` : ''} · <span className="badge badge-sm">{f.priority}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Today&apos;s Viewings ({todaysViewings.length})</h2>
          <Link href={lpath("/dashboard/agent/calendar")} className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>
        {todaysViewings.length === 0 ? (
          <EmptyState title="No viewings today" description="You have no viewings scheduled for today." />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {todaysViewings.slice(0, 8).map((v: any) => (
              <li key={v.id} className="list-row">
                <span className="font-semibold text-base-content">
                  {v.property?.title?.en ?? v.property?.title ?? 'Property'} —{' '}
                  <span className="badge badge-sm">{v.status}</span>
                </span>
                <span className="text-sm text-base-content/70"> · {v.customer?.name ?? 'Customer'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
