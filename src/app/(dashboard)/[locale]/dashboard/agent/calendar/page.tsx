import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'

export const dynamic = 'force-dynamic'

const VIEWING_STATUSES = ['requested', 'pending_confirmation', 'confirmed', 'rescheduled', 'cancelled', 'completed', 'no_show'] as const

export default async function AgentCalendarPage() {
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
      collection: 'viewing-requests',
      where: { assignedAgent: { equals: user.id } },
      sort: 'requestedDate',
      limit: 200,
      depth: 1,
      user,
      locale: locale as any,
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
    <div className="dash-content">
      <div>
        <h1 className="dash-page-title">{t('agent.calendarTitle')}</h1>
        <p className="mt-1 text-sm text-base-content/70">{t('agent.calendarSubtitle')}</p>
      </div>

      {dates.length === 0 ? (
        <p className="mt-4 text-base-content/70">{t('agent.noCalendar')}</p>
      ) : (
        dates.map((date) => (
          <section key={date} className="card dash-panel">
            <div className="card-body gap-3">
              <h2 className="dash-section-title">
                {date === 'undated'
                  ? t('forms.undated', { defaultValue: 'Undated' })
                  : new Date(date).toLocaleDateString(locale, {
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
                        {pickLocalized(v.property?.title, locale) || t('agent.defaultProperty')} —{' '}
                        <span className="badge badge-sm">{t(`status.${v.status}` as any) || v.status}</span>
                      </div>
                      <div className="dash-list-meta">
                        {v.customer?.name ?? t('agent.defaultCustomer')}
                        {v.requestedDate
                          ? ` · ${new Date(v.requestedDate).toLocaleTimeString(locale, {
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
