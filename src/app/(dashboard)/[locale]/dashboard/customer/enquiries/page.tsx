import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { DataTable } from '@/components/DataTable'
import { type ColumnDef } from '@/lib/dataTable'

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

export default async function MyEnquiries({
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
  await loadCurrencyConfig()
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const { docs, totalDocs, totalPages } = await payload.find({
    collection: 'enquiries',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
    locale: locale as any,
  })

  const columns: ColumnDef<any>[] = [
    {
      id: 'property',
      header: t('customer.defaultProperty'),
      sortKey: 'property',
      cell: (e) => (
        <>
          <Link href={lpath(`/dashboard/customer/enquiries/${e.id}`)} className="dash-list-title link link-hover">
            {pickLocalized(e.property?.title, locale) || t('customer.defaultProperty')}
          </Link>
          {e.property?.location?.name && (
            <div className="dash-list-meta">{pickLocalized(e.property.location.name, locale)}</div>
          )}
        </>
      ),
      exportValue: (e) => pickLocalized(e.property?.title, locale) || t('customer.defaultProperty'),
    },
    {
      id: 'reference',
      header: t('forms.reference', { defaultValue: 'Reference' }),
      sortKey: 'reference',
      cell: (e) => <span className="font-mono text-sm text-base-content/70">{e.reference ?? `ENQ-${e.id}`}</span>,
      exportValue: (e) => e.reference ?? `ENQ-${e.id}`,
    },
    {
      id: 'agent',
      header: t('customer.assignedAgent', { defaultValue: 'Assigned Agent' }),
      sortKey: 'assignedAgent',
      cell: (e) => (
        <span className="font-semibold text-base-content">
          {e.assignedAgent?.name ?? t('customer.assignedAgentFallback', { defaultValue: 'Assigned Agent' })}
        </span>
      ),
      exportValue: (e) => e.assignedAgent?.name ?? '',
    },
    {
      id: 'status',
      header: t('customer.status', { defaultValue: 'Status' }),
      sortKey: 'status',
      cell: (e) => (
        <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
          {t(`status.${e.status}` as any) || e.status}
        </span>
      ),
      exportValue: (e) => t(`status.${e.status}` as any) || e.status,
    },
    {
      id: 'date',
      header: t('customer.dateSent', { defaultValue: 'Date Sent' }),
      sortKey: 'createdAt',
      cell: (e) => <span className="text-base-content/70">{new Date(e.createdAt).toLocaleDateString(locale)}</span>,
      exportValue: (e) => new Date(e.createdAt).toLocaleDateString(locale),
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (e) => (
        <Link href={lpath(`/dashboard/customer/enquiries/${e.id}`)} className="btn btn-ghost btn-sm">
          {t('customer.viewThread', { defaultValue: 'View thread' })}
        </Link>
      ),
    },
  ]

  return (
    <div className="dash-content">
      <div className="dash-page-head">
        <div>
          <h1 className="dash-page-title flex items-center gap-2">
            {t('customer.enquiriesTitle')}
            {totalDocs > 0 && (
              <span className="badge badge-ghost badge-sm">{totalDocs}</span>
            )}
          </h1>
          <p className="dash-section-sub">{t('customer.enquiriesSubtitle')}</p>
        </div>
        <Link href={lpath('/properties')} className="btn btn-primary btn-sm">
          {t('customer.browseProperties')}
        </Link>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          title={t('customer.noEnquiries')}
          description={t('customer.noEnquiriesDesc')}
          action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
        />
      ) : (
        <DataTable
          docs={docs}
          columns={columns}
          locale={locale}
          rowKey={(e) => e.id}
          sort={{ basePath: lpath('/dashboard/customer/enquiries'), params: sp as Record<string, string>, current: sp.sort as string | undefined }}
        />
      )}

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath={lpath('/dashboard/customer/enquiries')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
