import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'

import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { DataTable } from '@/components/DataTable'
import { type ColumnDef } from '@/lib/dataTable'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_BADGE: Record<string, string> = {
  requested: 'text-info',
  pending_confirmation: 'text-warning',
  confirmed: 'badge-primary',
  rescheduled: 'text-warning',
  cancelled: 'text-error',
  completed: 'text-success',
  no_show: 'text-error',
}

export default async function MyViewings({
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
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const { docs, totalDocs, totalPages } = await payload.find({
    collection: 'viewing-requests',
    where: { customer: { equals: user.id } },
    sort: '-requestedDate',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
    locale: locale as any,
  })

  const columns: ColumnDef<any>[] = [
    {
      id: 'property',
      header: t('agent.defaultProperty', { defaultValue: 'Property' }),
      sortKey: 'property',
      cell: (v) => (
        <>
          <Link href={lpath(`/dashboard/customer/viewings/${v.id}`)} className="dash-list-title link link-hover">
            {pickLocalized(v.property?.title, locale) || t('agent.defaultProperty')}
          </Link>
          {v.property?.location?.name && (
            <div className="dash-list-meta">{pickLocalized(v.property.location.name, locale)}</div>
          )}
        </>
      ),
      exportValue: (v) => pickLocalized(v.property?.title, locale) || t('agent.defaultProperty'),
    },
    {
      id: 'scheduled',
      header: t('forms.scheduledDateTime', { defaultValue: 'Scheduled date & time' }),
      sortKey: 'requestedDate',
      cell: (v) => (
        <>
          <div className="font-semibold text-base-content">
            {new Date(v.requestedDate).toLocaleDateString(locale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
          <div className="dash-list-meta">
            {new Date(v.requestedDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </div>
        </>
      ),
      exportValue: (v) => new Date(v.requestedDate).toLocaleString(locale),
    },
    {
      id: 'agent',
      header: t('forms.assignedAgent', { defaultValue: 'Assigned agent' }),
      sortKey: 'assignedAgent',
      cell: (v) => (
        <span className="font-medium text-base-content">
          {v.assignedAgent?.name ?? t('forms.assignedAgentFallback', { defaultValue: 'Assigned agent' })}
        </span>
      ),
      exportValue: (v) => v.assignedAgent?.name ?? '',
    },
    {
      id: 'status',
      header: t('forms.status', { defaultValue: 'Status' }),
      sortKey: 'status',
      cell: (v) => (
        <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>
          {t(`status.${v.status}` as any) || v.status}
        </span>
      ),
      exportValue: (v) => t(`status.${v.status}` as any) || v.status,
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (v) => (
        <Link href={lpath(`/dashboard/customer/viewings/${v.id}`)} className="btn btn-ghost btn-sm">
          {t('forms.viewDetails', { defaultValue: 'View details' })}
        </Link>
      ),
    },
  ]

  return (
    <div className="dash-content">
      <div className="dash-page-head">
        <div>
          <h1 className="dash-page-title flex items-center gap-2">
            {t('customer.myViewingsTitle')}
            {totalDocs > 0 && (
              <span className="badge badge-ghost badge-sm">{totalDocs}</span>
            )}
          </h1>
          <p className="dash-section-sub">{t('customer.viewingsSubtitle')}</p>
        </div>
        <Link href={lpath('/properties')} className="btn btn-primary btn-sm">
          {t('forms.bookViewing', { defaultValue: 'Book viewing' })}
        </Link>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          title={t('customer.noViewings')}
          description={t('customer.noViewingsDesc')}
          action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
        />
      ) : (
        <DataTable
          docs={docs}
          columns={columns}
          locale={locale}
          rowKey={(v) => v.id}
          sort={{ basePath: lpath('/dashboard/customer/viewings'), params: sp as Record<string, string>, current: sp.sort as string | undefined }}
        />
      )}

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath={lpath('/dashboard/customer/viewings')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
