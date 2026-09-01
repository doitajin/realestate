import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { ExportBar } from '@/components/ExportBar'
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

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <div className="space-y-8">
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

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Property Inventory ({propTotal})</h2>
        </div>
        <StatGrid>
          <StatCard label="Total Properties" value={propTotal} accent="primary" />
          <StatCard label="Published" value={props.published ?? 0} accent="info" />
          <StatCard label="Sold" value={props.sold ?? 0} />
          <StatCard label="Rented" value={props.rented ?? 0} />
          <StatCard label="Reserved" value={props.reserved ?? 0} />
          <StatCard label="Draft" value={props.draft ?? 0} />
          <StatCard label="Pending Review" value={props.pending_review ?? 0} accent="warn" />
          <StatCard label="Archived" value={props.archived ?? 0} />
        </StatGrid>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Lead Pipeline ({leadTotal})</h2>
        </div>
        <StatGrid>
          <StatCard label="Total Leads" value={leadTotal} accent="primary" />
          <StatCard label="New" value={leads.new ?? 0} accent="warn" />
          <StatCard label="Contacted" value={leads.contacted ?? 0} accent="info" />
          <StatCard label="Qualified" value={leads.qualified ?? 0} />
          <StatCard label="Viewing Req." value={leads.viewing_requested ?? 0} />
          <StatCard label="Negotiating" value={leads.negotiating ?? 0} />
          <StatCard label="Converted" value={leads.converted ?? 0} accent="primary" />
          <StatCard label="Lost" value={leads.lost ?? 0} accent="alert" />
        </StatGrid>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Viewing Requests ({viewTotal})</h2>
        </div>
        <StatGrid>
          <StatCard label="Total Viewings" value={viewTotal} accent="primary" />
          <StatCard label="Requested" value={viewings.requested ?? 0} accent="warn" />
          <StatCard label="Confirmed" value={viewings.confirmed ?? 0} accent="info" />
          <StatCard label="Completed" value={viewings.completed ?? 0} accent="primary" />
          <StatCard label="Cancelled" value={viewings.cancelled ?? 0} />
          <StatCard label="No Show" value={viewings.no_show ?? 0} accent="alert" />
          <StatCard label="Rescheduled" value={viewings.rescheduled ?? 0} />
          <StatCard label="Pending Conf." value={viewings.pending_confirmation ?? 0} />
        </StatGrid>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">User Accounts by Role</h2>
        </div>
        <StatGrid>
          <StatCard label="Customers" value={users.customer ?? 0} />
          <StatCard label="Agents" value={users.agent ?? 0} accent="info" />
          <StatCard label="Admins" value={users.admin ?? 0} accent="primary" />
          <StatCard label="Super Admins" value={users.super_admin ?? 0} accent="primary" />
        </StatGrid>
      </section>
    </div>
  )
}

