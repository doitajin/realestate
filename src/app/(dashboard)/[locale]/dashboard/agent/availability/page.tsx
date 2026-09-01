import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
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
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-base-content">Availability</h1>
        <AvailabilityForm />
      </div>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">Working hours</h2>
          {recurring.length === 0 ? (
            <p className="text-base-content/70">No recurring hours set.</p>
          ) : (
            <ul className="list">
              {recurring.map((a: any) => (
                <li key={a.id} className="list-row">
                  <strong className="text-base-content">{DAY_LABELS[a.dayOfWeek] ?? a.dayOfWeek}</strong>{' '}
                  <span className="text-base-content/70">
                    {a.startTime}–{a.endTime}{' '}
                    {a.enabled ? '' : <span className="badge badge-sm">disabled</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">Blocked times</h2>
          {blocked.length === 0 ? (
            <p className="text-base-content/70">No blocked times.</p>
          ) : (
            <ul className="list">
              {blocked.map((a: any) => (
                <li key={a.id} className="list-row">
                  <strong className="text-base-content">{BLOCK_LABELS[a.blockReason] ?? a.blockReason}</strong>{' '}
                  <span className="text-base-content/70">
                    {a.blockStart ? new Date(a.blockStart).toLocaleDateString('en-GB') : ''}
                    {a.blockEnd ? ` → ${new Date(a.blockEnd).toLocaleDateString('en-GB')}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
