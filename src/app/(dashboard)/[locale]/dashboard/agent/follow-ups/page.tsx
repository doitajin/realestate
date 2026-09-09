import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'
import { FollowUpItem } from '@/components/agent/FollowUpItem'
import { FollowUpForm } from '@/components/agent/FollowUpForm'
import Link from 'next/link'
import { dashboardPage, followUpBuckets, type DashboardSearchParams } from '@/lib/dashboard'

export const dynamic = 'force-dynamic'

export default async function AgentFollowUpsPage({ searchParams }: { searchParams: Promise<DashboardSearchParams> }) {
  const locale = await getLocale()
  const [payload, t, tCommon] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
    getTranslations({ locale, namespace: 'common' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const params = await searchParams
  const buckets = followUpBuckets()

  // Leads the agent can attach a follow-up to. Without this the form cannot set
  // `lead`, so every follow-up would be orphaned from its customer.
  const leadsWhere: any =
    user.role === 'agent' ? { assignedAgent: { equals: user.id } } : {}
  const leadOptions = await payload
    .find({
      collection: 'enquiries',
      where: leadsWhere,
      sort: '-createdAt',
      limit: 100,
      depth: 1,
      user,
      overrideAccess: false,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[] }))
    .then((r: any) =>
      r.docs.map((l: any) => ({
        id: Number(l.id),
        label: `${l.reference ?? `Lead #${l.id}`} — ${l.customer?.name ?? l.guestName ?? 'Unknown'}`,
      })),
    )

  const sections = [
    { key: 'overdue', title: t('agent.overdueTitle') },
    { key: 'today', title: t('agent.todaysFollowUps') },
    { key: 'upcoming', title: t('agent.upcomingFollowUps') },
    { key: 'done', title: t('agent.completedCancelled') },
  ] as const
  const pages = Object.fromEntries(sections.map(({ key }) => [key, String(dashboardPage(params[key]))]))
  const results = await Promise.all(sections.map(({ key }) => payload.find({
      collection: 'follow-ups',
      where: { and: [{ agent: { equals: user.id } }, buckets[key]] },
      sort: [key === 'done' ? '-dueDate' : 'dueDate', 'id'],
      limit: 20,
      page: Number(pages[key]),
      // depth 2 so `lead.customer` resolves and the row can show who to contact.
      depth: 2,
      user,
      overrideAccess: false,
      locale: locale as any,
    })))
  const pageLink = (key: string, page: number) =>
    `${lpath('/dashboard/agent/follow-ups')}?${new URLSearchParams({ ...pages, [key]: String(page) })}#${key}`
  for (const [index, { key }] of sections.entries()) {
    if (Number(pages[key]) > Math.max(1, results[index].totalPages)) {
      redirect(pageLink(key, Math.max(1, results[index].totalPages)))
    }
  }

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
            leadLabel={f.lead ? (f.lead.reference ?? `Lead #${f.lead.id}`) : null}
            customerName={
              (f.lead && typeof f.lead === 'object'
                ? f.lead.customer?.name ?? f.lead.guestName
                : null) ?? null
            }
            customerPhone={
              (f.lead && typeof f.lead === 'object'
                ? f.lead.customer?.phone ?? f.lead.guestPhone
                : null) ?? null
            }
          />
        ))}
      </ul>
    )

  return (
    <div className="dash-content">
      <div className="dash-page-head">
        <h1 className="dash-page-title">{t('agent.followUpsTitle')}</h1>
        <FollowUpForm leads={leadOptions} />
      </div>

      {sections.map(({ key, title }, index) => {
        const result = results[index]
        const page = Number(pages[key])
        return (
          <section key={key} id={key} className="card dash-panel">
            <div className="card-body gap-3">
              <h2 className="dash-section-title">{title} ({result.totalDocs})</h2>
              {renderList(result.docs)}
              {(result.totalPages > 1 || page > 1) && (
                <nav className="join" aria-label={`${title}: ${tCommon('ariaPagination')}`}>
                  {page > 1 && <Link className="join-item btn btn-outline btn-sm" href={pageLink(key, page - 1)}>{tCommon('prev')}</Link>}
                  <span className="join-item btn btn-sm btn-disabled">{tCommon('pageOf', { page, total: result.totalPages })}</span>
                  {page < result.totalPages && <Link className="join-item btn btn-outline btn-sm" href={pageLink(key, page + 1)}>{tCommon('next')}</Link>}
                </nav>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
