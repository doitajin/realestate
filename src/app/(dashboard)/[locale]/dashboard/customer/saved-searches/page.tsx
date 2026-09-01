import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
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
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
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
    })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  const searches: any[] = result.docs

  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'

  return (
    <div className="space-y-8">
      <PageHeader
        title="Saved Searches & Alerts"
        description="Receive automatic notifications whenever new matching properties are listed"
      />

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Create New Alert</h2>
        </div>
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <SaveSearchForm />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Your Saved Searches ({searches.length})</h2>
        </div>
        {searches.length === 0 ? (
          <EmptyState
            title="No saved search alerts"
            description="Save your preferred filters to get notified when new homes hit the market."
          />
        ) : (
          <div className="overflow-x-auto rounded-box border border-base-300">
            <table className="table">
              <thead>
                <tr>
                  <th>Search Name</th>
                  <th>Filter Criteria</th>
                  <th>Alerts</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {searches.map((s: any) => {
                  const criteria = [s.purpose, s.location, s.minPrice ? `Min ${currencyCode} ${s.minPrice}` : '', s.maxPrice ? `Max ${currencyCode} ${s.maxPrice}` : '']
                    .filter(Boolean)
                    .join(' · ') || 'Any property'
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
                          {s.alertsEnabled ? '🔔 Instant Alerts' : '🔕 Inactive'}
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
          basePath="/dashboard/customer/saved-searches"
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
