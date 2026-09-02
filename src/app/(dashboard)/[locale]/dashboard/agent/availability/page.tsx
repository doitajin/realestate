import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { AvailabilityForm } from '@/components/agent/AvailabilityForm'

export const dynamic = 'force-dynamic'

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const BLOCK_REASONS = ['leave', 'meeting', 'personal', 'training', 'other'] as const

export default async function AgentAvailabilityPage() {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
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
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[] }))

  const recurring = result.docs.filter((a: any) => a.kind === 'recurring')
  const blocked = result.docs.filter((a: any) => a.kind === 'blocked')

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-base-content">{t('agent.availabilityTitle')}</h1>
        <AvailabilityForm />
      </div>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.workingHours', { defaultValue: 'Working hours' })}</h2>
          {recurring.length === 0 ? (
            <p className="text-base-content/70">{t('agent.noRecurringHours', { defaultValue: 'No recurring hours set.' })}</p>
          ) : (
            <ul className="list">
              {recurring.map((a: any) => (
                <li key={a.id} className="list-row">
                  <strong className="text-base-content">{t(`agentLead.day${a.dayOfWeek.charAt(0).toUpperCase() + a.dayOfWeek.slice(1)}` as any, { defaultValue: a.dayOfWeek })}</strong>{' '}
                  <span className="text-base-content/70">
                    {a.startTime}–{a.endTime}{' '}
                    {a.enabled ? '' : <span className="badge badge-sm">{t('forms.disabled', { defaultValue: 'disabled' })}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.blockedTimes', { defaultValue: 'Blocked times' })}</h2>
          {blocked.length === 0 ? (
            <p className="text-base-content/70">{t('agent.noBlockedTimes', { defaultValue: 'No blocked times.' })}</p>
          ) : (
            <ul className="list">
              {blocked.map((a: any) => (
                <li key={a.id} className="list-row">
                  <strong className="text-base-content">{t(`agentLead.blockReason${a.blockReason.charAt(0).toUpperCase() + a.blockReason.slice(1)}` as any, { defaultValue: a.blockReason })}</strong>{' '}
                  <span className="text-base-content/70">
                    {a.blockStart ? new Date(a.blockStart).toLocaleDateString(locale) : ''}
                    {a.blockEnd ? ` → ${new Date(a.blockEnd).toLocaleDateString(locale)}` : ''}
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
