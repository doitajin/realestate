import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SaveSearchForm } from '@/components/SaveSearchForm'
import { SavedSearchDeleteButton } from '@/components/SavedSearchDeleteButton'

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

  return (
    <div className="dashboard">
      <h1>Saved Searches</h1>
      <p className="muted">Get alerted when new properties match your saved criteria.</p>

      <section className="dashboard-section card bg-base-100 shadow-sm p-4">
        <h2>Save current search</h2>
        <SaveSearchForm />
      </section>

      <section className="dashboard-section card bg-base-100 shadow-sm p-4 mt-4">
        <h2>Your saved searches</h2>
        {searches.length === 0 ? (
          <p className="muted">No saved searches yet.</p>
        ) : (
          <ul className="simple-list">
            {searches.map((s: any) => (
              <li key={s.id} className="saved-search-row flex items-center justify-between">
                <div>
                  <strong>{s.name}</strong>
                  <div className="muted">
                    {[s.purpose, s.location, s.minPrice ? `min ${s.minPrice}` : '', s.maxPrice ? `max ${s.maxPrice}` : '']
                      .filter(Boolean)
                      .join(' · ') || 'Any criteria'}
                    {s.alertsEnabled ? ' · alerts on' : ' · alerts off'}
                  </div>
                </div>
                <SavedSearchDeleteButton id={Number(s.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
