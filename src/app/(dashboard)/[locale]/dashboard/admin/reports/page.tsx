import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { BreakdownChart } from '@/components/charts/BreakdownChart'
import { BarChartCard } from '@/components/charts/BarChartCard'
import { TrendChart } from '@/components/charts/LazyCharts'
import { getSiteBrand } from '@/lib/siteSettings'
import { lastMonths } from '@/lib/chartData'

export const dynamic = 'force-dynamic'

type Tally = Record<string, number>

async function tally(payload: any, collection: string, statusField: string): Promise<Tally> {
  const res = await payload
    .find({ collection, limit: 1000, depth: 0, overrideAccess: true })
    .catch(() => ({ docs: [] as any[] }))
  const out: Tally = {}
  for (const doc of res.docs as any[]) {
    const key = doc[statusField] ?? 'unknown'
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}

export default async function ReportsPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const t = await getTranslations({ locale, namespace: 'dashboard' })
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  const [props, leads, viewings, users] = await Promise.all([
    tally(payload, 'properties', 'status'),
    tally(payload, 'enquiries', 'status'),
    tally(payload, 'viewing-requests', 'status'),
    tally(payload, 'users', 'role'),
  ])

  const propTotal = Object.values(props).reduce((a, b) => a + b, 0)
  const leadTotal = Object.values(leads).reduce((a, b) => a + b, 0)
  const viewTotal = Object.values(viewings).reduce((a, b) => a + b, 0)

  const reportRows = [
    ...Object.entries(props).map(([k, v]) => ({ group: 'Properties', segment: k, count: v })),
    ...Object.entries(leads).map(([k, v]) => ({ group: 'Leads', segment: k, count: v })),
    ...Object.entries(viewings).map(([k, v]) => ({ group: 'Viewings', segment: k, count: v })),
    ...Object.entries(users).map(([k, v]) => ({ group: 'Users', segment: k, count: v })),
  ]

  const toPoints = (t: Tally) =>
    Object.entries(t)
      .map(([k, v]) => ({ label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), value: v }))
      .sort((a, b) => b.value - a.value)

  // Monochrome ramp — keeps the page color-neutral (no thematic hues);
  // categories stay distinguishable by lightness alone.
  const NEUTRALS = ['#111827', '#374151', '#4b5563', '#6b7280', '#9ca3af', '#cbd5e1', '#d1d5db', '#e5e7eb']

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  // Signup trend — COUNT(*) per month server-side. The `tally()` helper above
  // loads whole collections (up to 1000 docs); a 6-month trend must not, so it
  // counts instead.
  const months = lastMonths(6, locale)
  const signupCounts = await Promise.all(
    months.map((m) => {
      const [y, mo] = m.key.split('-').map(Number)
      const start = new Date(y, mo - 1, 1)
      const end = new Date(y, mo, 1)
      return payload
        .count({
          collection: 'users',
          where: {
            createdAt: {
              greater_than_equal: start.toISOString(),
              less_than: end.toISOString(),
            },
          },
        })
        .then((r) => r.totalDocs)
        .catch(() => 0)
    }),
  )
  const signupTrend = months.map((m, i) => ({ label: m.label, value: signupCounts[i] }))

  return (
    <div className="dash-content">
      <PageHeader
        title={t('admin.reportsAnalytics')}
        description={t('admin.reportsAnalyticsDesc')}
        actions={
          <div className="flex items-center gap-2">
            <ExportBar
              filename="reports-export"
              title={t('admin.reportsExportTitle', { brand })}
              rows={reportRows}
              columns={[
                { header: t('admin.colGroup'), key: 'group' },
                { header: t('admin.colSegment'), key: 'segment' },
                { header: t('admin.colCount'), key: 'count' },
              ]}
            />
            <a href={lpath("/dashboard/admin")} className="btn btn-ghost btn-sm">
              ← {t('admin.backToControlCenter')}
            </a>
          </div>
        }
      />

      <DashboardSection title={t('admin.propertyInventory')} description={t('admin.propertiesCount', { count: propTotal })}>
        <StatGrid>
          <StatCard label={t('admin.totalProperties')} value={propTotal} />
          <StatCard label={t('status.published')} value={props.published ?? 0} />
          <StatCard label={t('status.sold')} value={props.sold ?? 0} />
          <StatCard label={t('status.rented')} value={props.rented ?? 0} />
          <StatCard label={t('status.reserved')} value={props.reserved ?? 0} />
          <StatCard label={t('status.draft')} value={props.draft ?? 0} />
          <StatCard label={t('status.pending_review')} value={props.pending_review ?? 0} />
          <StatCard label={t('status.archived')} value={props.archived ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title={t('admin.leadPipeline')} description={t('admin.leadsCount', { count: leadTotal })}>
        <StatGrid>
          <StatCard label={t('admin.totalLeads')} value={leadTotal} />
          <StatCard label={t('status.new')} value={leads.new ?? 0} />
          <StatCard label={t('status.contacted')} value={leads.contacted ?? 0} />
          <StatCard label={t('status.qualified')} value={leads.qualified ?? 0} />
          <StatCard label={t('status.viewing_requested')} value={leads.viewing_requested ?? 0} />
          <StatCard label={t('status.negotiating')} value={leads.negotiating ?? 0} />
          <StatCard label={t('status.converted')} value={leads.converted ?? 0} />
          <StatCard label={t('status.lost')} value={leads.lost ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title={t('admin.viewingRequests')} description={t('admin.viewingsCount', { count: viewTotal })}>
        <StatGrid>
          <StatCard label={t('admin.totalViewings')} value={viewTotal} />
          <StatCard label={t('status.requested')} value={viewings.requested ?? 0} />
          <StatCard label={t('status.confirmed')} value={viewings.confirmed ?? 0} />
          <StatCard label={t('status.completed')} value={viewings.completed ?? 0} />
          <StatCard label={t('status.cancelled')} value={viewings.cancelled ?? 0} />
          <StatCard label={t('status.no_show')} value={viewings.no_show ?? 0} />
          <StatCard label={t('status.rescheduled')} value={viewings.rescheduled ?? 0} />
          <StatCard label={t('status.pending_confirmation')} value={viewings.pending_confirmation ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title={t('admin.userAccounts')} description={t('admin.distributionByRole')}>
        <StatGrid>
          <StatCard label={t('admin.customers')} value={users.customer ?? 0} />
          <StatCard label={t('admin.agents')} value={users.agent ?? 0} />
          <StatCard label={t('admin.admins')} value={users.admin ?? 0} />
          <StatCard label={t('admin.superAdmins')} value={users.super_admin ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title={t('admin.insightsTitle')} description={t('admin.last6Months')}>
        <TrendChart
          title={t('admin.userSignups')}
          subtitle={t('admin.last6Months')}
          data={signupTrend}
          valueLabel={t('admin.signups')}
        />
      </DashboardSection>

      <DashboardSection title={t('admin.visualBreakdown')} description={t('admin.visualBreakdownDesc')}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BreakdownChart title={t('admin.propertiesByStatus')} data={toPoints(props)} colors={NEUTRALS} />
          <BreakdownChart title={t('admin.usersByRole')} data={toPoints(users)} colors={NEUTRALS} />
          <BarChartCard title={t('admin.leadPipelineByStage')} data={toPoints(leads)} color="#6b7280" valueLabel={t('admin.leads')} />
          <BarChartCard title={t('admin.viewingRequestsByStatus')} data={toPoints(viewings)} color="#6b7280" valueLabel={t('admin.requests')} />
        </div>
      </DashboardSection>
    </div>
  )
}

