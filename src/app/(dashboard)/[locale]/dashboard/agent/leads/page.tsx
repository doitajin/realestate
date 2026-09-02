import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { Pagination } from '@/components/Pagination'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  assigned: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
}

const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const

export default async function AgentLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const priority = typeof sp.priority === 'string' ? sp.priority : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (priority) where.priority = { equals: priority }

  const result = await payload
    .find({ collection: 'enquiries', where, depth: 1, limit: PAGE_SIZE, page, sort: '-createdAt', user, locale: locale as any })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('agent.myLeadsTitle')}
        description={`${result.totalDocs} ${t('agent.assignedLeadsDesc', { defaultValue: 'assigned client enquiries and leads' })}`}
        actions={
          <ExportBar
            filename="my-leads-export"
            title={`${brand} — ${t('agent.myLeadsTitle')}`}
            rows={result.docs.map((e: any) => ({
              reference: e.reference ?? `Lead #${e.id}`,
              property: pickLocalized(e.property?.title, locale) || t('forms.generalEnquiry', { defaultValue: 'General enquiry' }),
              client: e.customer?.name ?? e.guestName ?? t('forms.guest', { defaultValue: 'Guest' }),
              email: e.customer?.email ?? e.guestEmail ?? '',
              phone: e.customer?.phone ?? e.guestPhone ?? '',
              status: t(`status.${e.status}` as any) || e.status,
              priority: t(`agentLead.priority${e.priority ? e.priority.charAt(0).toUpperCase() + e.priority.slice(1) : 'Normal'}` as any, { defaultValue: e.priority ?? 'Normal' }),
              date: new Date(e.createdAt).toLocaleDateString(locale),
            }))}
            columns={[
              { header: t('forms.reference', { defaultValue: 'Reference' }), key: 'reference' },
              { header: t('agent.defaultProperty', { defaultValue: 'Property' }), key: 'property' },
              { header: t('forms.client', { defaultValue: 'Client' }), key: 'client' },
              { header: t('auth.email', { defaultValue: 'Email' }), key: 'email' },
              { header: t('auth.phone', { defaultValue: 'Phone' }), key: 'phone' },
              { header: t('forms.status', { defaultValue: 'Status' }), key: 'status' },
              { header: t('forms.priority', { defaultValue: 'Priority' }), key: 'priority' },
              { header: t('forms.date', { defaultValue: 'Date' }), key: 'date' },
            ]}
          />
        }
      />

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <form method="get" className="flex flex-wrap items-end gap-4">
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.status', { defaultValue: 'Status' })}</legend>
              <select name="status" defaultValue={status} className="select select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                {Object.keys(STATUS_BADGE).map((v) => (
                  <option key={v} value={v}>
                    {t(`status.${v}` as any) || v}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.priority', { defaultValue: 'Priority' })}</legend>
              <select name="priority" defaultValue={priority} className="select select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                {PRIORITIES.map((v) => (
                  <option key={v} value={v}>
                    {t(`agentLead.priority${v.charAt(0).toUpperCase() + v.slice(1)}` as any, { defaultValue: v })}
                  </option>
                ))}
              </select>
            </fieldset>
            <button type="submit" className="btn btn-primary">
              {t('common.filter')}
            </button>
          </form>
        </div>
      </section>

      {result.totalDocs === 0 ? (
        <EmptyState
          title={t('agent.noLeads')}
          description={t('agent.noLeadsDesc', { defaultValue: 'No leads matched your selected filter criteria.' })}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>{t('forms.leadRef', { defaultValue: 'Lead / Ref' })}</th>
                <th>{t('agent.defaultProperty', { defaultValue: 'Property' })}</th>
                <th>{t('forms.clientContact', { defaultValue: 'Client / Contact' })}</th>
                <th>{t('forms.status', { defaultValue: 'Status' })}</th>
                <th>{t('forms.priority', { defaultValue: 'Priority' })}</th>
                <th>{t('forms.date', { defaultValue: 'Date' })}</th>
                <th className="text-right">{t('common.viewAll')}</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((e: any) => (
                <tr key={e.id} className="border-b border-base-300">
                  <td>
                    <Link href={lpath(`/dashboard/agent/leads/${e.id}`)} className="font-semibold text-base-content hover:text-primary">
                      {e.reference ?? `Lead #${e.id}`}
                    </Link>
                  </td>
                  <td>
                    <span className="font-semibold text-base-content">
                      {pickLocalized(e.property?.title, locale) || t('forms.generalEnquiry', { defaultValue: 'General enquiry' })}
                    </span>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">
                      {e.customer?.name ?? e.guestName ?? t('forms.guest', { defaultValue: 'Guest' })}
                    </div>
                    {(e.customer?.email || e.guestEmail || e.customer?.phone || e.guestPhone) && (
                      <div className="text-sm text-base-content/70">
                        {e.customer?.email ?? e.guestEmail ?? ''}
                        {(e.customer?.phone || e.guestPhone) ? ` · ${e.customer?.phone ?? e.guestPhone}` : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
                      {t(`status.${e.status}` as any) || e.status}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-sm badge-ghost">
                      {t(`agentLead.priority${e.priority ? e.priority.charAt(0).toUpperCase() + e.priority.slice(1) : 'Normal'}` as any, { defaultValue: e.priority ?? 'Normal' })}
                    </span>
                  </td>
                  <td className="text-base-content/70">
                    {new Date(e.createdAt).toLocaleDateString(locale)}
                  </td>
                  <td className="text-right">
                    <Link href={lpath(`/dashboard/agent/leads/${e.id}`)} className="btn btn-ghost btn-sm">
                      {t('forms.viewDetails', { defaultValue: 'View details' })}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath={lpath('/dashboard/agent/leads')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
