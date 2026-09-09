import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'
import { ReviewProperty } from '@/components/ReviewProperty'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'
import { EmptyState } from '@/components/EmptyState'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'
import { BreakdownChart } from '@/components/charts/BreakdownChart'
import { BarChartCard } from '@/components/charts/BarChartCard'
import { groupCount } from '@/lib/chartData'

export const dynamic = 'force-dynamic'

const STATUS_BADGE: Record<string, string> = {
  new: 'text-info',
  assigned: 'text-info',
  contacted: 'text-warning',
  qualified: 'text-warning',
  viewing_requested: 'text-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'text-success',
  lost: 'text-error',
  pending_review: 'text-warning',
  rejected: 'text-error',
  published: 'text-success',
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export default async function AgentDashboard() {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await payload.auth({ headers: await headers() })
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin')) {
    redirect(lpath('/login'))
  }

  const isAdmin = user.role === 'admin' || user.role === 'super_admin'
  const today = startOfToday()

  const [properties, leads, viewings, followUps, pending] = await Promise.all([
    payload
      .find({ collection: 'properties', where: { assignedAgent: { equals: user.id } }, depth: 1, limit: 200, user, locale: locale as any })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, depth: 1, limit: 200, user, locale: locale as any })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({
        collection: 'viewing-requests',
        where: { assignedAgent: { equals: user.id } },
        depth: 1,
        limit: 200,
        user,
        locale: locale as any,
      })
      .catch(() => ({ docs: [] as any[], totalDocs: 0 })),
    payload
      .find({ collection: 'follow-ups', where: { agent: { equals: user.id } }, depth: 0, limit: 200, user, locale: locale as any })
      .catch(() => ({ docs: [] as any[] })),
    isAdmin
      ? payload.find({
        collection: 'properties',
        where: { status: { in: ['pending_review', 'rejected'] } },
        depth: 1,
        limit: 20,
        locale: locale as any,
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
    { label: t('agent.newLeads'), value: newLeads, href: lpath('/dashboard/agent/leads?status=new'), accent: newLeads > 0 ? 'warn' : undefined },
    { label: t('agent.uncontactedLeads'), value: uncontacted, href: lpath('/dashboard/agent/leads?status=new') },
    { label: t('agent.openLeads'), value: openLeads, href: lpath('/dashboard/agent/leads') },
    { label: t('agent.todaysFollowUps'), value: todaysFollowUps.length, href: lpath('/dashboard/agent/follow-ups'), accent: 'info' },
    { label: t('agent.todaysViewings'), value: todaysViewings.length, href: lpath('/dashboard/agent/calendar'), accent: 'info' },
    { label: t('agent.upcomingViewings'), value: upcomingViewings.length, href: lpath('/dashboard/agent/calendar') },
    { label: t('agent.overdueFollowUps'), value: overdueFollowUps.length, href: lpath('/dashboard/agent/follow-ups'), accent: overdueFollowUps.length > 0 ? 'alert' : undefined },
    { label: t('agent.assignedProperties'), value: properties.totalDocs, href: lpath('/dashboard/agent/properties') },
  ]

  const propertyStatus = groupCount(properties.docs, 'status')
  const leadStatus = groupCount(leads.docs, 'status')
  const viewingStatus = groupCount(viewings.docs, 'status')

  const title = isAdmin ? t('agent.adminTitle') : t('agent.agentTitle')

  return (
    <>
      <PageHeader title={title} description={t('agent.welcome', { name: user.name })} />

      <StatGrid>
        {queue.map((q) => (
          <StatCard key={q.label} label={q.label} value={q.value} href={q.href} accent={q.accent as any} />
        ))}
      </StatGrid>

      <DashboardSection title={t('agent.performanceInsights')}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BreakdownChart title={t('agent.listingsByStatus')} data={propertyStatus} />
          <BarChartCard title={t('agent.leadsByStage')} data={leadStatus} valueLabel="Leads" />
          <BreakdownChart title={t('agent.viewingsByStatus')} data={viewingStatus} />
        </div>
      </DashboardSection>

      {isAdmin && (
        <DashboardSection title={t('agent.propertyApproval', { count: pending.totalDocs })}>
          {pending.totalDocs === 0 ? (
            <EmptyState title={t('agent.nothingToReview')} description={t('agent.nothingToReviewDesc')} />
          ) : (
            <ul className="dash-list">
              {pending.docs.map((p: any) => (
                <li key={p.id}>
                  <div className="min-w-0">
                    <span className="dash-list-title">{pickLocalized(p.title, locale)}</span>{' '}
                    <span className={`badge badge-sm ${STATUS_BADGE[p.status] ?? 'badge-ghost'}`}>
                      {t(`status.${p.status}` as any) || p.status}
                    </span>
                    <div className="dash-list-meta">
                      {p.price ? formatPrice(p.price, p.currency) : ''} ·{' '}
                      {p.assignedAgent?.name ?? t('agent.noAgent')}
                    </div>
                    {p.status === 'rejected' && p.rejectionReason && (
                      <div className="dash-list-meta">{t('agent.reason')}: {p.rejectionReason}</div>
                    )}
                  </div>
                  <ReviewProperty id={p.id} />
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>
      )}

      <DashboardSection
        title={t('agent.todaysFollowUpsTitle', { count: todaysFollowUps.length })}
        actions={
          <Link href={lpath('/dashboard/agent/follow-ups')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        }
      >
        {todaysFollowUps.length === 0 ? (
          <EmptyState title={t('agent.nothingDueToday')} description={t('agent.nothingDueTodayDesc')} />
        ) : (
          <ul className="dash-list">
            {todaysFollowUps.slice(0, 8).map((f: any) => (
              <li key={f.id}>
                <span className="dash-list-title">{f.title}</span>
                <span className="dash-list-meta">
                  {f.dueTime ? `${f.dueTime} · ` : ''}
                  <span className="badge badge-sm">{f.priority}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection
        title={t('agent.todaysViewingsTitle', { count: todaysViewings.length })}
        actions={
          <Link href={lpath('/dashboard/agent/calendar')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        }
      >
        {todaysViewings.length === 0 ? (
          <EmptyState title={t('agent.noViewingsToday')} description={t('agent.noViewingsTodayDesc')} />
        ) : (
          <ul className="dash-list">
            {todaysViewings.slice(0, 8).map((v: any) => (
              <li key={v.id}>
                <span className="dash-list-title">
                  {pickLocalized(v.property?.title, locale) || t('agent.defaultProperty')}{' '}
                  <span className="badge badge-sm">{t(`status.${v.status}` as any) || v.status}</span>
                </span>
                <span className="dash-list-meta">{v.customer?.name ?? t('agent.defaultCustomer')}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
    </>
  )
}
