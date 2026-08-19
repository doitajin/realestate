import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

const STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  pending_confirmation: 'Pending Confirmation',
  confirmed: 'Confirmed',
  rescheduled: 'Rescheduled',
  cancelled: 'Cancelled',
  completed: 'Completed',
  no_show: 'No Show',
}

export default async function AgentCalendarPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const result = await payload
    .find({
      collection: 'viewing-requests',
      where: { assignedAgent: { equals: user.id } },
      sort: 'requestedDate',
      limit: 200,
      depth: 1,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  // Group by date string (YYYY-MM-DD)
  const groups: Record<string, any[]> = {}
  for (const v of result.docs) {
    const key = v.requestedDate ? v.requestedDate.slice(0, 10) : 'undated'
    if (!groups[key]) groups[key] = []
    groups[key].push(v)
  }
  const dates = Object.keys(groups).sort()

  return (
    <div className="dashboard">
      <h1>Viewing Calendar</h1>
      <p className="muted">Your upcoming and past viewings, grouped by date.</p>

      {dates.length === 0 ? (
        <p className="muted mt-4">No viewing requests assigned.</p>
      ) : (
        dates.map((date) => (
          <section key={date} className="dashboard-section card bg-base-100 shadow p-4 mt-4">
            <h2>
              {date === 'undated'
                ? 'Undated'
                : new Date(date).toLocaleDateString('en-GB', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
            </h2>
            <ul className="simple-list">
              {groups[date].map((v: any) => (
                <li key={v.id} className="py-2 border-b border-base-300">
                  <div className="font-semibold">
                    {v.property?.title?.en ?? v.property?.title ?? 'Property'} —{' '}
                    <span className="status-pill">{STATUS_LABELS[v.status] ?? v.status}</span>
                  </div>
                  <div className="muted text-sm">
                    {v.customer?.name ?? 'Customer'}
                    {v.requestedDate
                      ? ` · ${new Date(v.requestedDate).toLocaleTimeString('en-GB', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
