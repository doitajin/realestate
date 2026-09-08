import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import { SavedSearchDeleteButton } from '@/components/SavedSearchDeleteButton'
import { savedSearchListingHref } from '@/lib/savedSearch'
import Link from 'next/link'

import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { DataTable } from '@/components/DataTable'
import { type ColumnDef } from '@/lib/dataTable'
import { getSiteSettings } from '@/lib/siteSettings'
import { loadCurrencyConfig } from '@/lib/format'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

export default async function SavedSearchesPage({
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

  const result = await payload
    .find({
      collection: 'saved-searches',
      where: { customer: { equals: user.id } },
      sort: '-createdAt',
      limit: PAGE_SIZE,
      page,
      depth: 0,
      user,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const searches: any[] = result.docs

  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'

  const criteriaOf = (s: any) => {
    const purpose = s.purpose ? t(`purpose.${s.purpose}` as any, { defaultValue: s.purpose }) : ''
    const locName = s.location ? pickLocalized({ name: s.location }, locale) : ''
    const minPrice = s.minPrice ? `${t('common.min', { defaultValue: 'Min' })} ${currencyCode} ${s.minPrice}` : ''
    const maxPrice = s.maxPrice ? `${t('common.max', { defaultValue: 'Max' })} ${currencyCode} ${s.maxPrice}` : ''
    return [purpose, locName, minPrice, maxPrice]
      .filter(Boolean)
      .join(' · ') || t('forms.anyProperty', { defaultValue: 'Any property' })
  }

  const columns: ColumnDef<any>[] = [
    {
      id: 'name',
      header: t('forms.searchName', { defaultValue: 'Search name' }),
      sortKey: 'name',
      cell: (s) => <span className="font-semibold text-base-content">{s.name}</span>,
      exportValue: (s) => s.name,
    },
    {
      id: 'criteria',
      header: t('forms.criteria', { defaultValue: 'Filter criteria' }),
      cell: (s) => <span className="text-base-content/70">{criteriaOf(s)}</span>,
      exportValue: (s) => criteriaOf(s),
    },
    {
      id: 'alerts',
      header: t('forms.alerts', { defaultValue: 'Alerts' }),
      sortKey: 'alertsEnabled',
      cell: (s) => (
        <span className={`badge badge-sm ${s.alertsEnabled ? 'text-success' : 'badge-ghost'}`}>
          {s.alertsEnabled
            ? t('forms.alertsActive', { defaultValue: '🔔 Instant alerts' })
            : t('forms.alertsInactive', { defaultValue: '🔕 Inactive' })}
        </span>
      ),
      exportValue: (s) => (s.alertsEnabled ? t('forms.alertsActive', { defaultValue: 'Instant alerts' }) : t('forms.alertsInactive', { defaultValue: 'Inactive' })),
    },
    {
      header: t('customer.viewResults'),
      align: 'right',
      cell: (s) => (
        <Link href={savedSearchListingHref(locale, s)} className="btn btn-ghost btn-sm">
          {t('customer.viewResults')}
        </Link>
      ),
    },
    {
      header: t('common.viewAll'),
      align: 'right',
      cell: (s) => <SavedSearchDeleteButton id={Number(s.id)} />,
    },
  ]

  return (
    <div className="dash-content">
      <div className="dash-page-head">
        <div>
          <h1 className="dash-page-title flex items-center gap-2">
            {t('customer.savedSearchesTitle')}
            {searches.length > 0 && (
              <span className="badge badge-ghost badge-sm">{searches.length}</span>
            )}
          </h1>
          <p className="dash-section-sub">{t('customer.savedSearchesSubtitle')}</p>
        </div>
      </div>

      <section>
        <div className="dash-section-head">
          <h2 className="dash-section-title">
            {t('customer.yourSavedSearches', { defaultValue: 'Your saved searches' })} ({searches.length})
          </h2>
        </div>
        {searches.length === 0 ? (
          <EmptyState
            title={t('customer.noSavedSearches')}
            description={t('customer.noSavedSearchesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.findProperty') }}
          />
        ) : (
          <DataTable
            docs={searches}
            columns={columns}
            locale={locale}
            rowKey={(s) => s.id}
            sort={{ basePath: lpath('/dashboard/customer/saved-searches'), params: sp as Record<string, string>, current: sp.sort as string | undefined }}
          />
        )}
      </section>

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages ?? 1}
          basePath={lpath('/dashboard/customer/saved-searches')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
