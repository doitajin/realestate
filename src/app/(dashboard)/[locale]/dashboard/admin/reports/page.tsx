import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { BreakdownChart } from '@/components/charts/BreakdownChart'
import { BarChartCard } from '@/components/charts/BarChartCard'
import { getSiteBrand } from '@/lib/siteSettings'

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

  return (
    <div className="dash-content">
      <PageHeader
        title="Reports & Analytics"
        description="Comprehensive metrics across properties, leads, viewings, and users"
        actions={
          <div className="flex items-center gap-2">
            <ExportBar
              filename="reports-export"
              title={`${brand} — Reports & Analytics`}
              rows={reportRows}
              columns={[
                { header: 'Group', key: 'group' },
                { header: 'Segment', key: 'segment' },
                { header: 'Count', key: 'count' },
              ]}
            />
            <a href={lpath("/dashboard/admin")} className="btn btn-ghost btn-sm">
              ← Back to Control Center
            </a>
          </div>
        }
      />

      <DashboardSection title="Property Inventory" description={`${propTotal} properties`}>
        <StatGrid>
          <StatCard label="Total Properties" value={propTotal} />
          <StatCard label="Published" value={props.published ?? 0} />
          <StatCard label="Sold" value={props.sold ?? 0} />
          <StatCard label="Rented" value={props.rented ?? 0} />
          <StatCard label="Reserved" value={props.reserved ?? 0} />
          <StatCard label="Draft" value={props.draft ?? 0} />
          <StatCard label="Pending Review" value={props.pending_review ?? 0} />
          <StatCard label="Archived" value={props.archived ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title="Lead Pipeline" description={`${leadTotal} leads`}>
        <StatGrid>
          <StatCard label="Total Leads" value={leadTotal} />
          <StatCard label="New" value={leads.new ?? 0} />
          <StatCard label="Contacted" value={leads.contacted ?? 0} />
          <StatCard label="Qualified" value={leads.qualified ?? 0} />
          <StatCard label="Viewing Req." value={leads.viewing_requested ?? 0} />
          <StatCard label="Negotiating" value={leads.negotiating ?? 0} />
          <StatCard label="Converted" value={leads.converted ?? 0} />
          <StatCard label="Lost" value={leads.lost ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title="Viewing Requests" description={`${viewTotal} requests`}>
        <StatGrid>
          <StatCard label="Total Viewings" value={viewTotal} />
          <StatCard label="Requested" value={viewings.requested ?? 0} />
          <StatCard label="Confirmed" value={viewings.confirmed ?? 0} />
          <StatCard label="Completed" value={viewings.completed ?? 0} />
          <StatCard label="Cancelled" value={viewings.cancelled ?? 0} />
          <StatCard label="No Show" value={viewings.no_show ?? 0} />
          <StatCard label="Rescheduled" value={viewings.rescheduled ?? 0} />
          <StatCard label="Pending Conf." value={viewings.pending_confirmation ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title="User Accounts" description="Distribution by role">
        <StatGrid>
          <StatCard label="Customers" value={users.customer ?? 0} />
          <StatCard label="Agents" value={users.agent ?? 0} />
          <StatCard label="Admins" value={users.admin ?? 0} />
          <StatCard label="Super Admins" value={users.super_admin ?? 0} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection title="Visual Breakdown" description="Distributions across every segment">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BreakdownChart title="Property Inventory by Status" data={toPoints(props)} colors={NEUTRALS} />
          <BreakdownChart title="Users by Role" data={toPoints(users)} colors={NEUTRALS} />
          <BarChartCard title="Lead Pipeline by Stage" data={toPoints(leads)} color="#6b7280" valueLabel="Leads" />
          <BarChartCard title="Viewing Requests by Status" data={toPoints(viewings)} color="#6b7280" valueLabel="Requests" />
        </div>
      </DashboardSection>
    </div>
  )
}

