import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { FollowUpItem } from '@/components/agent/FollowUpItem'
import { FollowUpForm } from '@/components/agent/FollowUpForm'

export const dynamic = 'force-dynamic'

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export default async function AgentFollowUpsPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const result = await payload
    .find({
      collection: 'follow-ups',
      where: { agent: { equals: user.id } },
      sort: 'dueDate',
      limit: 200,
      depth: 1,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  const today = startOfToday()
  const isToday = (d?: string) => d && new Date(d).getTime() >= today && new Date(d).getTime() < today + 86400000
  const isOverdue = (d?: string, s?: string) => d && new Date(d).getTime() < today && s === 'pending'

  const todayItems = result.docs.filter((f: any) => isToday(f.dueDate))
  const upcoming = result.docs.filter((f: any) => f.dueDate && new Date(f.dueDate).getTime() >= today + 86400000)
  const overdue = result.docs.filter((f: any) => isOverdue(f.dueDate, f.status))
  const done = result.docs.filter((f: any) => f.status === 'completed' || f.status === 'cancelled')

  const renderList = (items: any[]) =>
    items.length === 0 ? (
      <p className="muted">None.</p>
    ) : (
      <ul className="simple-list card bg-base-100 shadow-sm p-4 divide-y">
        {items.map((f: any) => (
          <FollowUpItem
            key={f.id}
            id={f.id}
            title={f.title}
            dueDate={f.dueDate}
            dueTime={f.dueTime}
            status={f.status}
            priority={f.priority}
            leadId={f.lead?.id ?? null}
          />
        ))}
      </ul>
    )

  return (
    <div className="dashboard">
      <div className="section-head">
        <h1>Follow-ups & Tasks</h1>
        <FollowUpForm />
      </div>

      <section className="dashboard-section card bg-base-100 shadow p-4">
        <h2>Overdue ({overdue.length})</h2>
        {renderList(overdue)}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Today ({todayItems.length})</h2>
        {renderList(todayItems)}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Upcoming ({upcoming.length})</h2>
        {renderList(upcoming)}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Completed / Cancelled ({done.length})</h2>
        {renderList(done)}
      </section>
    </div>
  )
}
