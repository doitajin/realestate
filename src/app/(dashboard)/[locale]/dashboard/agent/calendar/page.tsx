import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'
import { Pagination } from '@/components/Pagination'
import { dashboardDay, dashboardPage, type DashboardSearchParams } from '@/lib/dashboard'

export const dynamic = 'force-dynamic'

export default async function AgentCalendarPage({ searchParams }: { searchParams: Promise<DashboardSearchParams> }) {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const params = await searchParams
  const page = dashboardPage(params.page)
  const history = params.window === 'history'
  const { today } = dashboardDay()
  const result = await payload.find({
      collection: 'viewing-requests',
      where: {
        assignedAgent: { equals: user.id },
        requestedDate: history ? { less_than: today } : { greater_than_equal: today },
      },
      sort: [history ? '-requestedDate' : 'requestedDate', 'id'],
      limit: 25,
      page,
      depth: 1,
      user,
      overrideAccess: false,
      locale: locale as any,
    })

  if (page > Math.max(1, result.totalPages)) {
    redirect(lpath(`/dashboard/agent/calendar?page=${Math.max(1, result.totalPages)}${history ? '&window=history' : ''}`))
  }

  const groups: Record<string, any[]> = {}
  for (const v of result.docs) {
    const key = v.requestedDate ? v.requestedDate.slice(0, 10) : 'undated'
    if (!groups[key]) groups[key] = []
    groups[key].push(v)
  }
  const dates = Object.keys(groups).sort()
  if (history) dates.reverse()

  return (
    <div className="dash-content">
      <div>
        <h1 className="dash-page-title">{t('agent.calendarTitle')}</h1>
        <p className="mt-1 text-sm text-base-content/70">{t('agent.calendarSubtitle')}</p>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={t('agent.calendarTitle')}>
        <Link href={lpath('/dashboard/agent/calendar')} className={`btn btn-sm ${!history ? 'btn-primary' : 'btn-ghost'}`} aria-current={!history ? 'page' : undefined}>
          {locale === 'ar' ? 'اليوم والقادم' : 'Today & upcoming'}
        </Link>
        <Link href={lpath('/dashboard/agent/calendar?window=history')} className={`btn btn-sm ${history ? 'btn-primary' : 'btn-ghost'}`} aria-current={history ? 'page' : undefined}>
          {locale === 'ar' ? 'السجل' : 'History'}
        </Link>
      </nav>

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
      <Pagination page={page} totalPages={result.totalPages} basePath={lpath('/dashboard/agent/calendar')} params={history ? { window: 'history' } : {}} />
    </div>
  )
}
