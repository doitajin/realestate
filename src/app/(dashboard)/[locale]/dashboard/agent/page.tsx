import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'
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
import { Pagination } from '@/components/Pagination'
import { ACTIVE_VIEWING_STATUSES, dashboardDay, dashboardPage, dashboardStatusCounts, followUpBuckets, LEAD_STATUSES, PROPERTY_STATUSES, VIEWING_STATUSES, type DashboardSearchParams } from '@/lib/dashboard'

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
  approved: 'text-success',
  rejected: 'text-error',
  published: 'text-success',
}

export default async function AgentDashboard({ searchParams }: { searchParams: Promise<DashboardSearchParams> }) {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin')) {
    redirect(lpath('/login'))
  }

  const isAdmin = user.role === 'admin' || user.role === 'super_admin'
  const { today, tomorrow } = dashboardDay()
  const buckets = followUpBuckets(new Date(today))
  const assigned = { assignedAgent: { equals: user.id } }
  const agent = { agent: { equals: user.id } }
  const viewingActive = { status: { in: ACTIVE_VIEWING_STATUSES } }
  const page = dashboardPage((await searchParams).page)

  const [properties, leads, viewings, todaysFollowUps, todaysViewings, upcomingViewings, overdueFollowUps, pending] = await Promise.all([
    dashboardStatusCounts(payload, 'properties', assigned, PROPERTY_STATUSES, user),
    dashboardStatusCounts(payload, 'enquiries', assigned, LEAD_STATUSES, user),
    dashboardStatusCounts(payload, 'viewing-requests', assigned, VIEWING_STATUSES, user),
    payload.find({ collection: 'follow-ups', where: { and: [agent, buckets.today] }, depth: 0, limit: 8, sort: ['dueDate', 'id'], user, overrideAccess: false, locale: locale as any }),
    payload.find({ collection: 'viewing-requests', where: { and: [assigned, viewingActive, { requestedDate: { greater_than_equal: today, less_than: tomorrow } }] }, depth: 1, limit: 8, sort: ['requestedDate', 'id'], user, overrideAccess: false, locale: locale as any }),
    payload.count({ collection: 'viewing-requests', where: { and: [assigned, viewingActive, { requestedDate: { greater_than_equal: tomorrow } }] }, user, overrideAccess: false }),
    payload.count({ collection: 'follow-ups', where: { and: [agent, buckets.overdue] }, user, overrideAccess: false }),
    isAdmin
      ? payload.find({
        collection: 'properties',
        where: { status: { in: ['pending_review', 'approved', 'rejected'] } },
        depth: 1,
        limit: 20,
        page,
        sort: ['createdAt', 'id'],
        user,
        overrideAccess: false,
        locale: locale as any,
      })
      : Promise.resolve({ docs: [] as any[], totalDocs: 0, totalPages: 1 }),
  ])

  if (isAdmin && page > Math.max(1, pending.totalPages)) {
    redirect(lpath(`/dashboard/agent?page=${Math.max(1, pending.totalPages)}`))
  }

  const newLeads = leads.series.find((item) => item.label === 'new')?.value ?? 0
  const uncontacted = newLeads
  const openLeads = leads.series.reduce((sum, item) => ['converted', 'lost'].includes(item.label) ? sum : sum + item.value, 0)

  const queue = [
    { label: t('agent.newLeads'), value: newLeads, href: lpath('/dashboard/agent/leads?status=new'), accent: newLeads > 0 ? 'warn' : undefined },
    { label: t('agent.uncontactedLeads'), value: uncontacted, href: lpath('/dashboard/agent/leads?status=new') },
    { label: t('agent.openLeads'), value: openLeads, href: lpath('/dashboard/agent/leads') },
    { label: t('agent.todaysFollowUps'), value: todaysFollowUps.totalDocs, href: lpath('/dashboard/agent/follow-ups'), accent: 'info' },
    { label: t('agent.todaysViewings'), value: todaysViewings.totalDocs, href: lpath('/dashboard/agent/calendar'), accent: 'info' },
    { label: t('agent.upcomingViewings'), value: upcomingViewings.totalDocs, href: lpath('/dashboard/agent/calendar') },
    { label: t('agent.overdueFollowUps'), value: overdueFollowUps.totalDocs, href: lpath('/dashboard/agent/follow-ups'), accent: overdueFollowUps.totalDocs > 0 ? 'alert' : undefined },
    { label: t('agent.assignedProperties'), value: properties.totalDocs, href: lpath('/dashboard/agent/properties') },
  ]

  const propertyStatus = properties.series
  const leadStatus = leads.series
  const viewingStatus = viewings.series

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
                  <ReviewProperty id={p.id} status={p.status} />
                </li>
              ))}
            </ul>
          )}
          <Pagination page={page} totalPages={pending.totalPages} basePath={lpath('/dashboard/agent')} params={{}} />
        </DashboardSection>
      )}

      <DashboardSection
        title={t('agent.todaysFollowUpsTitle', { count: todaysFollowUps.totalDocs })}
        actions={
          <Link href={lpath('/dashboard/agent/follow-ups')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        }
      >
        {todaysFollowUps.totalDocs === 0 ? (
          <EmptyState title={t('agent.nothingDueToday')} description={t('agent.nothingDueTodayDesc')} />
        ) : (
          <ul className="dash-list">
            {todaysFollowUps.docs.map((f: any) => (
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
        title={t('agent.todaysViewingsTitle', { count: todaysViewings.totalDocs })}
        actions={
          <Link href={lpath('/dashboard/agent/calendar')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        }
      >
        {todaysViewings.totalDocs === 0 ? (
          <EmptyState title={t('agent.noViewingsToday')} description={t('agent.noViewingsTodayDesc')} />
        ) : (
          <ul className="dash-list">
            {todaysViewings.docs.map((v: any) => (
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
