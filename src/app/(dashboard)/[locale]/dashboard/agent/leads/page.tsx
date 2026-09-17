import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ExportBar } from '@/components/ExportBar'
import { Pagination } from '@/components/Pagination'
import { DataTable } from '@/components/DataTable'
import { toExportColumns, toExportRows, type ColumnDef } from '@/lib/dataTable'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_BADGE: Record<string, string> = {
  new: 'text-info',
  contacted: 'text-warning',
  qualified: 'text-warning',
  viewing_requested: 'text-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'text-success',
  lost: 'text-error',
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
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const priority = typeof sp.priority === 'string' ? sp.priority : ''
  const assigned = typeof sp.assigned === 'string' ? sp.assigned : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1
  const sortParam = typeof sp.sort === 'string' ? sp.sort : '-createdAt'

  const spStr = Object.fromEntries(
    Object.entries(sp)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => [k, v as string]),
  ) as Record<string, string>
  const sortParams = { ...spStr }
  delete sortParams.sort

  const where: Record<string, any> = {}
  if (user.role === 'agent') where.assignedAgent = { equals: user.id }
  if (status) where.status = { equals: status }
  if (priority) where.priority = { equals: priority }
  // Admin/super_admin only: work the unassigned-leads queue or filter by
  // assignment state. Agents are already scoped to their own leads.
  if (user.role !== 'agent') {
    if (assigned === 'unassigned') where.assignedAgent = { exists: false }
    else if (assigned === 'assigned') where.assignedAgent = { exists: true }
  }

  const result = await payload
    .find({ collection: 'enquiries', where, depth: 1, limit: PAGE_SIZE, page, sort: sortParam, user, locale: locale as any })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  const prioLabel = (e: any) =>
    t(`agentLead.priority${e.priority ? e.priority.charAt(0).toUpperCase() + e.priority.slice(1) : 'Normal'}` as any, {
      defaultValue: e.priority ?? 'Normal',
    })

  // Single column definition drives both the table and the CSV/PDF export.
  const columns: ColumnDef<any>[] = [
    {
      id: 'reference',
      header: t('forms.leadRef', { defaultValue: 'Lead / Ref' }),
      sortKey: 'reference',
      cell: (e) => (
        <Link
          href={lpath(`/dashboard/agent/leads/${e.id}`)}
          className="dash-list-title link link-hover"
        >
          {e.reference ?? `Lead #${e.id}`}
        </Link>
      ),
      accessor: (e) => e.reference ?? `Lead #${e.id}`,
    },
    {
      id: 'property',
      header: t('agent.defaultProperty', { defaultValue: 'Property' }),
      cell: (e) => (
        <span className="font-semibold text-base-content">
          {pickLocalized(e.property?.title, locale) || t('forms.generalEnquiry', { defaultValue: 'General enquiry' })}
        </span>
      ),
      exportValue: (e) =>
        pickLocalized(e.property?.title, locale) || t('forms.generalEnquiry', { defaultValue: 'General enquiry' }),
    },
    {
      id: 'client',
      header: t('forms.clientContact', { defaultValue: 'Client / Contact' }),
      cell: (e) => (
        <>
          <div className="font-semibold text-base-content">
            {e.customer?.name ?? e.guestName ?? t('forms.guest', { defaultValue: 'Guest' })}
          </div>
          {(e.customer?.email || e.guestEmail || e.customer?.phone || e.guestPhone) && (
            <div className="dash-list-meta">
              {e.customer?.email ?? e.guestEmail ?? ''}
              {(e.customer?.phone || e.guestPhone) ? ` · ${e.customer?.phone ?? e.guestPhone}` : ''}
            </div>
          )}
        </>
      ),
      exportValue: (e) => e.customer?.name ?? e.guestName ?? t('forms.guest', { defaultValue: 'Guest' }),
    },
    {
      id: 'email',
      header: t('auth.email', { defaultValue: 'Email' }),
      hidden: true,
      exportValue: (e) => e.customer?.email ?? e.guestEmail ?? '',
    },
    {
      id: 'phone',
      header: t('auth.phone', { defaultValue: 'Phone' }),
      hidden: true,
      exportValue: (e) => e.customer?.phone ?? e.guestPhone ?? '',
    },
    {
      id: 'status',
      header: t('forms.status', { defaultValue: 'Status' }),
      sortKey: 'status',
      cell: (e) => (
        <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
          {t(`status.${e.status}` as any) || e.status}
        </span>
      ),
      exportValue: (e) => t(`status.${e.status}` as any) || e.status,
    },
    {
      id: 'priority',
      header: t('forms.priority', { defaultValue: 'Priority' }),
      sortKey: 'priority',
      cell: (e) => <span className="badge badge-sm badge-ghost">{prioLabel(e)}</span>,
      exportValue: (e) => prioLabel(e),
    },
    {
      id: 'date',
      header: t('forms.date', { defaultValue: 'Date' }),
      sortKey: 'createdAt',
      cell: (e) => <span className="text-base-content/70">{new Date(e.createdAt).toLocaleDateString(locale)}</span>,
      exportValue: (e) => new Date(e.createdAt).toLocaleDateString(locale),
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (e) => (
        <Link href={lpath(`/dashboard/agent/leads/${e.id}`)} className="btn btn-ghost btn-sm">
          {t('forms.viewDetails', { defaultValue: 'View details' })}
        </Link>
      ),
    },
  ]

  return (
    <div className="dash-content">
      <PageHeader
        title={t('agent.myLeadsTitle')}
        description={`${result.totalDocs} ${t('agent.assignedLeadsDesc', { defaultValue: 'assigned client enquiries and leads' })}`}
        actions={
          <ExportBar
            filename="my-leads-export"
            title={`${brand} — ${t('agent.myLeadsTitle')}`}
            rows={toExportRows(result.docs, columns)}
            columns={toExportColumns(columns)}
          />
        }
      />

      <section className="card dash-panel">
        <div className="card-body">
          <form method="get" className="flex flex-wrap items-end gap-4">
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.status', { defaultValue: 'Status' })}</legend>
              <select name="status" defaultValue={status} className="select select-sm select-bordered w-full">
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
              <select name="priority" defaultValue={priority} className="select select-sm select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                {PRIORITIES.map((v) => (
                  <option key={v} value={v}>
                    {t(`agentLead.priority${v.charAt(0).toUpperCase() + v.slice(1)}` as any, { defaultValue: v })}
                  </option>
                ))}
              </select>
            </fieldset>
            {user.role !== 'agent' && (
              <fieldset className="w-full sm:w-48">
                <legend className="fieldset-legend">
                  {t('agentLead.assignedAgent', { defaultValue: 'Assigned agent' })}
                </legend>
                <select name="assigned" defaultValue={assigned} className="select select-sm select-bordered w-full">
                  <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                  <option value="unassigned">{t('agentLead.unassigned', { defaultValue: 'Unassigned' })}</option>
                  <option value="assigned">{t('agentLead.assigned', { defaultValue: 'Assigned' })}</option>
                </select>
              </fieldset>
            )}
            <button type="submit" className="btn btn-sm btn-primary">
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
        <DataTable
          docs={result.docs}
          columns={columns}
          locale={locale}
          rowKey={(e) => e.id}
          sort={{ basePath: lpath('/dashboard/agent/leads'), params: sortParams, current: sortParam }}
        />
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath={lpath('/dashboard/agent/leads')}
          params={spStr}
        />
      </div>
    </div>
  )
}
