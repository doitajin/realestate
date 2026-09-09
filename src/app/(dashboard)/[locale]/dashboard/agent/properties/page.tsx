import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { authenticate } from '@/lib/auth'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { ExportBar } from '@/components/ExportBar'
import { SubmitPropertyButton } from '@/components/agent/SubmitPropertyButton'
import { DataTable } from '@/components/DataTable'
import { toExportColumns, toExportRows, type ColumnDef } from '@/lib/dataTable'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-ghost',
  pending_review: 'text-warning',
  approved: 'text-info',
  published: 'text-success',
  reserved: 'badge-primary',
  sold: 'badge-secondary',
  rented: 'badge-secondary',
  expired: 'badge-ghost',
  rejected: 'text-error',
  archived: 'badge-ghost',
}

const PROPERTY_STATUSES = ['draft', 'pending_review', 'approved', 'published', 'reserved', 'sold', 'rented', 'expired', 'rejected', 'archived'] as const

export default async function AgentPropertiesPage({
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
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const purpose = typeof sp.purpose === 'string' ? sp.purpose : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1
  const sortParam = typeof sp.sort === 'string' ? sp.sort : '-updatedAt'

  const spStr = Object.fromEntries(
    Object.entries(sp)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => [k, v as string]),
  ) as Record<string, string>
  const sortParams = { ...spStr }
  delete sortParams.sort

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (purpose) where.purpose = { equals: purpose }

  const result = await payload
    .find({ collection: 'properties', where, depth: 1, limit: PAGE_SIZE, page, sort: sortParam, user, locale: locale as any })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  // Single column definition drives both the table and the CSV/PDF export.
  const columns: ColumnDef<any>[] = [
    {
      id: 'property',
      header: t('agent.defaultProperty', { defaultValue: 'Property' }),
      cell: (p) => (
        <Link href={lpath(`/properties/${p.slug}`)} className="dash-list-title link link-hover">
          {pickLocalized(p.title, locale)}
        </Link>
      ),
      accessor: (p) => pickLocalized(p.title, locale),
    },
    {
      id: 'typePurpose',
      header: t('forms.typePurpose', { defaultValue: 'Type & purpose' }),
      sortKey: 'purpose',
      cell: (p) => (
        <>
          <div className="font-semibold text-base-content">
            {p.purpose === 'rent'
              ? t('purpose.rent', { defaultValue: 'For Rent' })
              : t('purpose.sale', { defaultValue: 'For Sale' })}
          </div>
          {p.propertyType?.name && (
            <div className="dash-list-meta">{pickLocalized(p.propertyType.name, locale)}</div>
          )}
        </>
      ),
      exportValue: (p) =>
        `${p.purpose === 'rent' ? t('purpose.rent', { defaultValue: 'For Rent' }) : t('purpose.sale', { defaultValue: 'For Sale' })}${p.propertyType?.name ? ` ${pickLocalized(p.propertyType.name, locale)}` : ''}`,
    },
    {
      id: 'location',
      header: t('forms.location', { defaultValue: 'Location' }),
      cell: (p) => <span className="text-base-content/70">{pickLocalized(p.location?.name, locale) || '—'}</span>,
      exportValue: (p) => pickLocalized(p.location?.name, locale) || '—',
    },
    {
      id: 'price',
      header: t('forms.price', { defaultValue: 'Price' }),
      sortKey: 'price',
      cell: (p) => <span className="font-bold text-primary">{formatPrice(p.price, p.currency)}</span>,
      exportValue: (p) => formatPrice(p.price, p.currency),
    },
    {
      id: 'status',
      header: t('forms.status', { defaultValue: 'Status' }),
      sortKey: 'status',
      cell: (p) => (
        <span className={`badge badge-sm ${STATUS_BADGE[p.status] ?? 'badge-ghost'}`}>
          {t(`status.${p.status}` as any) || p.status}
        </span>
      ),
      exportValue: (p) => t(`status.${p.status}` as any) || p.status,
    },
    {
      id: 'updated',
      header: t('forms.updated', { defaultValue: 'Updated' }),
      sortKey: 'updatedAt',
      cell: (p) => <span className="text-base-content/70">{new Date(p.updatedAt).toLocaleDateString(locale)}</span>,
      exportValue: (p) => new Date(p.updatedAt).toLocaleDateString(locale),
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (p) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Link href={lpath(`/properties/${p.slug}`)} className="btn btn-ghost btn-sm">
            {t('forms.view', { defaultValue: 'View' })}
          </Link>
          <a href={`/admin/collections/properties/${p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            {t('forms.edit', { defaultValue: 'Edit' })} ↗
          </a>
          {(p.status === 'draft' || p.status === 'rejected') && <SubmitPropertyButton id={p.id} />}
        </div>
      ),
    },
  ]

  return (
    <div className="dash-content">
      <PageHeader
        title={t('agent.myPropertiesTitle')}
        description={`${result.totalDocs} ${t('agent.assignedListings', { defaultValue: 'assigned property listings' })}`}
        actions={
          <>
            <ExportBar
              filename="my-properties-export"
              title={`${brand} — ${t('agent.myPropertiesTitle')}`}
              rows={toExportRows(result.docs, columns)}
              columns={toExportColumns(columns)}
            />
            <a href="/admin/collections/properties/create" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              {t('agent.newProperty')}
            </a>
          </>
        }
      />

      <section className="card dash-panel">
        <div className="card-body">
          <form method="get" className="flex flex-wrap items-end gap-4">
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.status', { defaultValue: 'Status' })}</legend>
              <select name="status" defaultValue={status} className="select select-sm select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                {PROPERTY_STATUSES.map((v) => (
                  <option key={v} value={v}>
                    {t(`status.${v}` as any) || v}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.purpose', { defaultValue: 'Purpose' })}</legend>
              <select name="purpose" defaultValue={purpose} className="select select-sm select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                <option value="sale">{t('purpose.sale', { defaultValue: 'For Sale' })}</option>
                <option value="rent">{t('purpose.rent', { defaultValue: 'For Rent' })}</option>
              </select>
            </fieldset>
            <button type="submit" className="btn btn-sm btn-primary">
              {t('common.filter')}
            </button>
          </form>
        </div>
      </section>

      {result.totalDocs === 0 ? (
        <EmptyState
          title={t('agent.noProperties')}
          description={t('agent.noPropertiesDesc', { defaultValue: 'You currently have no properties assigned under this filter.' })}
        />
      ) : (
        <DataTable
          docs={result.docs}
          columns={columns}
          locale={locale}
          rowKey={(p) => p.id}
          sort={{ basePath: lpath('/dashboard/agent/properties'), params: sortParams, current: sortParam }}
        />
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath={lpath('/dashboard/agent/properties')}
          params={spStr}
        />
      </div>
    </div>
  )
}
