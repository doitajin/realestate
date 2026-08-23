import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SaveSearchForm } from '@/components/SaveSearchForm'
import { SavedSearchDeleteButton } from '@/components/SavedSearchDeleteButton'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { getSiteSettings } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

export default async function SavedSearchesPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const result = await payload
    .find({
      collection: 'saved-searches',
      where: { customer: { equals: user.id } },
      sort: '-createdAt',
      limit: 100,
      depth: 0,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  const searches: any[] = result.docs

  // Currency code from site settings, so the saved-search criteria use the
  // configured currency instead of a hardcoded OMR.
  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'

  return (
    <div className="dashboard">
      <PageHeader
        title="Saved Searches & Alerts"
        description="Receive automatic notifications whenever new matching properties are listed"
      />

      <section className="dashboard-section">
        <div className="section-head">
          <h2>Create New Alert</h2>
        </div>
        <SaveSearchForm />
      </section>

      <section className="dashboard-section">
        <div className="section-head">
          <h2>Your Saved Searches ({searches.length})</h2>
        </div>
        {searches.length === 0 ? (
          <EmptyState
            title="No saved search alerts"
            description="Save your preferred filters to get notified when new homes hit the market."
          />
        ) : (
          <div className="table-responsive">
            <table className="dashboard-data-table">
              <thead>
                <tr>
                  <th>Search Name</th>
                  <th>Filter Criteria</th>
                  <th>Alerts</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {searches.map((s: any) => {
                  const criteria = [s.purpose, s.location, s.minPrice ? `Min ${currencyCode} ${s.minPrice}` : '', s.maxPrice ? `Max ${currencyCode} ${s.maxPrice}` : '']
                    .filter(Boolean)
                    .join(' · ') || 'Any property'
                  return (
                    <tr key={s.id}>
                      <td>
                        <span className="table-cell-title">{s.name}</span>
                      </td>
                      <td className="table-cell-muted">
                        {criteria}
                      </td>
                      <td>
                        <span className={`badge ${s.alertsEnabled ? 'badge-success' : 'badge-ghost'}`}>
                          {s.alertsEnabled ? '🔔 Instant Alerts' : '🔕 Inactive'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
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
    </div>
  )
}

