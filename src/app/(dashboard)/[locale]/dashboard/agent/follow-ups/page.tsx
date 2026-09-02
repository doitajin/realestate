import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { FollowUpItem } from '@/components/agent/FollowUpItem'
import { FollowUpForm } from '@/components/agent/FollowUpForm'

export const dynamic = 'force-dynamic'

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export default async function AgentFollowUpsPage() {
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
      collection: 'follow-ups',
      where: { agent: { equals: user.id } },
      sort: 'dueDate',
      limit: 200,
      depth: 1,
      user,
      locale: locale as any,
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
      <p className="text-base-content/70">{t('common.none', { defaultValue: 'None.' })}</p>
    ) : (
      <ul className="bg-base-100 rounded-box shadow-sm divide-y divide-base-300">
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-base-content">{t('agent.followUpsTitle')}</h1>
        <FollowUpForm />
      </div>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.overdueTitle', { defaultValue: 'Overdue' })} ({overdue.length})</h2>
          {renderList(overdue)}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.todaysFollowUps', { defaultValue: 'Today' })} ({todayItems.length})</h2>
          {renderList(todayItems)}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.upcomingFollowUps', { defaultValue: 'Upcoming' })} ({upcoming.length})</h2>
          {renderList(upcoming)}
        </div>
      </section>

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="text-lg font-display font-semibold text-base-content">{t('agent.completedCancelled', { defaultValue: 'Completed / Cancelled' })} ({done.length})</h2>
          {renderList(done)}
        </div>
      </section>
    </div>
  )
}
