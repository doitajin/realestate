import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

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

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="stat bg-base-100 shadow rounded-box">
      <div className="stat-title">{label}</div>
      <div className="stat-value text-2xl">{value}</div>
    </div>
  )
}

export default async function ReportsPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect('/dashboard')

  const [props, leads, viewings, users] = await Promise.all([
    tally(payload, 'properties', 'status'),
    tally(payload, 'enquiries', 'status'),
    tally(payload, 'viewing-requests', 'status'),
    tally(payload, 'users', 'role'),
  ])

  const propTotal = Object.values(props).reduce((a, b) => a + b, 0)
  const leadTotal = Object.values(leads).reduce((a, b) => a + b, 0)
  const viewTotal = Object.values(viewings).reduce((a, b) => a + b, 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reports &amp; Analytics</h1>
        <a href="/dashboard/admin" className="btn btn-sm btn-ghost">
          ← Control Center
        </a>
      </div>

      <section>
        <h2 className="text-lg font-semibold mb-2">Properties</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total" value={propTotal} />
          <StatCard label="Published" value={props.published ?? 0} />
          <StatCard label="Sold" value={props.sold ?? 0} />
          <StatCard label="Rented" value={props.rented ?? 0} />
          <StatCard label="Reserved" value={props.reserved ?? 0} />
          <StatCard label="Draft" value={props.draft ?? 0} />
          <StatCard label="Pending Review" value={props.pending_review ?? 0} />
          <StatCard label="Archived" value={props.archived ?? 0} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Leads</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total" value={leadTotal} />
          <StatCard label="New" value={leads.new ?? 0} />
          <StatCard label="Contacted" value={leads.contacted ?? 0} />
          <StatCard label="Qualified" value={leads.qualified ?? 0} />
          <StatCard label="Viewing Req." value={leads.viewing_requested ?? 0} />
          <StatCard label="Negotiating" value={leads.negotiating ?? 0} />
          <StatCard label="Converted" value={leads.converted ?? 0} />
          <StatCard label="Lost" value={leads.lost ?? 0} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Viewings</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Total" value={viewTotal} />
          <StatCard label="Requested" value={viewings.requested ?? 0} />
          <StatCard label="Confirmed" value={viewings.confirmed ?? 0} />
          <StatCard label="Completed" value={viewings.completed ?? 0} />
          <StatCard label="Cancelled" value={viewings.cancelled ?? 0} />
          <StatCard label="No Show" value={viewings.no_show ?? 0} />
          <StatCard label="Rescheduled" value={viewings.rescheduled ?? 0} />
          <StatCard label="Pending Conf." value={viewings.pending_confirmation ?? 0} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Users by Role</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Customers" value={users.customer ?? 0} />
          <StatCard label="Agents" value={users.agent ?? 0} />
          <StatCard label="Admins" value={users.admin ?? 0} />
          <StatCard label="Super Admins" value={users.super_admin ?? 0} />
        </div>
      </section>
    </div>
  )
}
