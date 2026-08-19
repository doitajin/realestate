import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AvailabilityForm } from '@/components/agent/AvailabilityForm'

export const dynamic = 'force-dynamic'

const DAY_LABELS: Record<string, string> = {
  sunday: 'Sunday',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
}

const BLOCK_LABELS: Record<string, string> = {
  leave: 'Leave',
  meeting: 'Meeting',
  personal: 'Personal',
  training: 'Training',
  other: 'Other',
}

export default async function AgentAvailabilityPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect('/login')

  const result = await payload
    .find({
      collection: 'agent-availability',
      where: { agent: { equals: user.id } },
      sort: 'dayOfWeek',
      limit: 200,
      depth: 0,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  const recurring = result.docs.filter((a: any) => a.kind === 'recurring')
  const blocked = result.docs.filter((a: any) => a.kind === 'blocked')

  return (
    <div className="dashboard">
      <div className="section-head">
        <h1>Availability</h1>
        <AvailabilityForm />
      </div>

      <section className="dashboard-section card bg-base-100 shadow p-4">
        <h2>Working hours</h2>
        {recurring.length === 0 ? (
          <p className="muted">No recurring hours set.</p>
        ) : (
          <ul className="simple-list">
            {recurring.map((a: any) => (
              <li key={a.id} className="py-2 border-b border-base-300">
                <strong>{DAY_LABELS[a.dayOfWeek] ?? a.dayOfWeek}</strong> · {a.startTime}–{a.endTime}{' '}
                {a.enabled ? '' : <span className="status-pill">disabled</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>Blocked times</h2>
        {blocked.length === 0 ? (
          <p className="muted">No blocked times.</p>
        ) : (
          <ul className="simple-list">
            {blocked.map((a: any) => (
              <li key={a.id} className="py-2 border-b border-base-300">
                <strong>{BLOCK_LABELS[a.blockReason] ?? a.blockReason}</strong> ·{' '}
                {a.blockStart ? new Date(a.blockStart).toLocaleDateString('en-GB') : ''}
                {a.blockEnd ? ` → ${new Date(a.blockEnd).toLocaleDateString('en-GB')}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
