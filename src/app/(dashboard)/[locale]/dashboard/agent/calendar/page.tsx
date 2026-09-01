import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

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
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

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

  const groups: Record<string, any[]> = {}
  for (const v of result.docs) {
    const key = v.requestedDate ? v.requestedDate.slice(0, 10) : 'undated'
    if (!groups[key]) groups[key] = []
    groups[key].push(v)
  }
  const dates = Object.keys(groups).sort()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-display font-bold text-base-content">Viewing Calendar</h1>
        <p className="mt-1 text-sm text-base-content/70">Your upcoming and past viewings, grouped by date.</p>
      </div>

      {dates.length === 0 ? (
        <p className="mt-4 text-base-content/70">No viewing requests assigned.</p>
      ) : (
        dates.map((date) => (
          <section key={date} className="card bg-base-100 shadow-sm">
            <div className="card-body gap-3">
              <h2 className="text-lg font-display font-semibold text-base-content">
                {date === 'undated'
                  ? 'Undated'
                  : new Date(date).toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
              </h2>
              <ul className="list">
                {groups[date].map((v: any) => (
                  <li key={v.id} className="list-row">
                    <div className="min-w-0">
                      <div className="font-semibold text-base-content">
                        {v.property?.title?.en ?? v.property?.title ?? 'Property'} —{' '}
                        <span className="badge badge-sm">{STATUS_LABELS[v.status] ?? v.status}</span>
                      </div>
                      <div className="text-sm text-base-content/70">
                        {v.customer?.name ?? 'Customer'}
                        {v.requestedDate
                          ? ` · ${new Date(v.requestedDate).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))
      )}
    </div>
  )
}
