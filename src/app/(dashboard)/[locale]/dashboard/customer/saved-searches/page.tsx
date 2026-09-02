import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import { SaveSearchForm } from '@/components/SaveSearchForm'
import { SavedSearchDeleteButton } from '@/components/SavedSearchDeleteButton'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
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

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('customer.savedSearchesTitle')}
        description={t('customer.savedSearchesSubtitle')}
      />

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">{t('customer.createAlert', { defaultValue: 'Create new alert' })}</h2>
        </div>
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <SaveSearchForm />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">
            {t('customer.yourSavedSearches', { defaultValue: 'Your saved searches' })} ({searches.length})
          </h2>
        </div>
        {searches.length === 0 ? (
          <EmptyState
            title={t('customer.noSavedSearches')}
            description={t('customer.noSavedSearchesDesc')}
          />
        ) : (
          <div className="overflow-x-auto rounded-box border border-base-300">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('forms.searchName', { defaultValue: 'Search name' })}</th>
                  <th>{t('forms.criteria', { defaultValue: 'Filter criteria' })}</th>
                  <th>{t('forms.alerts', { defaultValue: 'Alerts' })}</th>
                  <th className="text-right">{t('common.viewAll')}</th>
                </tr>
              </thead>
              <tbody>
                {searches.map((s: any) => {
                  const purpose = s.purpose ? t(`purpose.${s.purpose}` as any, { defaultValue: s.purpose }) : ''
                  const locName = s.location ? pickLocalized({ name: s.location }, locale) : ''
                  const minPrice = s.minPrice ? `${t('common.min', { defaultValue: 'Min' })} ${currencyCode} ${s.minPrice}` : ''
                  const maxPrice = s.maxPrice ? `${t('common.max', { defaultValue: 'Max' })} ${currencyCode} ${s.maxPrice}` : ''
                  const criteria = [purpose, locName, minPrice, maxPrice]
                    .filter(Boolean)
                    .join(' · ') || t('forms.anyProperty', { defaultValue: 'Any property' })
                  return (
                    <tr key={s.id} className="border-b border-base-300">
                      <td>
                        <span className="font-semibold text-base-content">{s.name}</span>
                      </td>
                      <td className="text-base-content/70">
                        {criteria}
                      </td>
                      <td>
                        <span className={`badge badge-sm ${s.alertsEnabled ? 'badge-success' : 'badge-ghost'}`}>
                          {s.alertsEnabled
                            ? t('forms.alertsActive', { defaultValue: '🔔 Instant alerts' })
                            : t('forms.alertsInactive', { defaultValue: '🔕 Inactive' })}
                        </span>
                      </td>
                      <td className="text-right">
                        <SavedSearchDeleteButton id={Number(s.id)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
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
