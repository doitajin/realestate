import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AgentPerformancePage() {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const [leads, viewings, followUps, activities] = await Promise.all([
    payload
      .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, limit: 1, depth: 0, user, locale: locale as any })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'viewing-requests', where: { assignedAgent: { equals: user.id } }, limit: 1, depth: 0, user, locale: locale as any })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'follow-ups', where: { agent: { equals: user.id }, status: { equals: 'pending' } }, limit: 1, depth: 0, user, locale: locale as any })
      .catch(() => ({ totalDocs: 0 })),
    payload
      .find({ collection: 'lead-activities', where: { agent: { equals: user.id } }, limit: 1, depth: 0, user, locale: locale as any })
      .catch(() => ({ totalDocs: 0 })),
  ])

  const allLeads = await payload
    .find({ collection: 'enquiries', where: { assignedAgent: { equals: user.id } }, limit: 1000, depth: 0, user, locale: locale as any })
    .catch(() => ({ docs: [] as any[] }))
  const allViewings = await payload
    .find({ collection: 'viewing-requests', where: { assignedAgent: { equals: user.id } }, limit: 1000, depth: 0, user, locale: locale as any })
    .catch(() => ({ docs: [] as any[] }))
  const allFollowUps = await payload
    .find({ collection: 'follow-ups', where: { agent: { equals: user.id } }, limit: 1000, depth: 0, user, locale: locale as any })
    .catch(() => ({ docs: [] as any[] }))

  const countBy = (docs: any[], field: string, value: any) =>
    docs.filter((d) => d[field] === value).length

  const contacted = countBy(allLeads.docs, 'status', 'contacted')
  const qualified = allLeads.docs.filter((d: any) =>
    ['qualified', 'viewing_requested', 'viewing_scheduled', 'negotiating', 'converted'].includes(d.status),
  ).length
  const converted = countBy(allLeads.docs, 'status', 'converted')
  const lost = countBy(allLeads.docs, 'status', 'lost')
  const completedViewings = countBy(allViewings.docs, 'status', 'completed')
  const overdueFus = allFollowUps.docs.filter(
    (f: any) => f.status === 'pending' && f.dueDate && new Date(f.dueDate).getTime() < new Date().getTime(),
  ).length

  const stats = [
    { label: t('agent.stats.leadsReceived', { defaultValue: 'Leads received' }), value: leads.totalDocs },
    { label: t('agent.stats.contacted', { defaultValue: 'Contacted' }), value: contacted },
    { label: t('agent.stats.qualified', { defaultValue: 'Qualified' }), value: qualified },
    { label: t('agent.stats.viewings', { defaultValue: 'Viewings' }), value: viewings.totalDocs },
    { label: t('agent.stats.completedViewings', { defaultValue: 'Completed viewings' }), value: completedViewings },
    { label: t('agent.stats.conversions', { defaultValue: 'Conversions' }), value: converted },
    { label: t('agent.stats.lostLeads', { defaultValue: 'Lost leads' }), value: lost },
    { label: t('agent.stats.overdueFollowUps', { defaultValue: 'Overdue follow-ups' }), value: overdueFus },
    { label: t('agent.stats.activitiesLogged', { defaultValue: 'Activities logged' }), value: activities.totalDocs },
  ]

  return (
    <div className="dash-content">
      <div>
        <h1 className="dash-page-title">{t('agent.performanceTitle')}</h1>
        <p className="mt-1 text-sm text-base-content/70">{t('agent.performanceSubtitle')}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card dash-panel">
            <div className="card-body items-center text-center gap-1">
              <div className="text-3xl font-display font-bold text-primary">{s.value}</div>
              <div className="dash-list-meta">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
