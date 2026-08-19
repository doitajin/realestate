import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReviewProperty } from '@/components/ReviewProperty'

export const dynamic = 'force-dynamic'

export default async function AgentDashboard() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin')) {
    redirect('/login')
  }

  const isAdmin = user.role === 'admin' || user.role === 'super_admin'

  const [properties, enquiries, viewings, pending] = await Promise.all([
    payload.find({
      collection: 'properties',
      where: { assignedAgent: { equals: user.id } },
      depth: 1,
      limit: 20,
    }),
    payload.find({
      collection: 'enquiries',
      where: { assignedAgent: { equals: user.id } },
      depth: 1,
      limit: 20,
    }),
    payload.find({
      collection: 'viewing-requests',
      where: { assignedAgent: { equals: user.id } },
      depth: 1,
      limit: 20,
    }),
    isAdmin
      ? payload.find({
          collection: 'properties',
          where: { status: { in: ['pending_review', 'rejected'] } },
          depth: 1,
          limit: 20,
        })
      : Promise.resolve({ docs: [], totalDocs: 0 }),
  ])

  const title = isAdmin ? 'Admin Dashboard' : 'Agent Dashboard'

  return (
    <div className="dashboard">
      <h1>{title}</h1>
      <p className="muted">Welcome, {user.name}.</p>

      {isAdmin && (
        <section className="dashboard-section card bg-base-100 shadow p-4">
          <h2>Property Approval ({pending.totalDocs})</h2>
          {pending.totalDocs === 0 ? (
            <p className="muted">No properties awaiting review.</p>
          ) : (
            <ul className="simple-list">
              {pending.docs.map((p: any) => (
                <li key={p.id}>
                  <div className="review-row">
                    <div>
                      <strong>{p.title?.en ?? p.title}</strong>{' '}
                      <span className="badge">{p.status}</span>
                      <div className="muted">
                        {p.price ? `${p.price} ${p.currency ?? 'OMR'}` : ''} ·{' '}
                        {p.assignedAgent?.name ?? 'No agent'}
                      </div>
                      {p.status === 'rejected' && p.rejectionReason && (
                        <div className="muted">Reason: {p.rejectionReason}</div>
                      )}
                    </div>
                    <ReviewProperty id={p.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>My Properties ({properties.totalDocs})</h2>
        {properties.totalDocs === 0 ? (
          <p className="muted">No assigned properties.</p>
        ) : (
          <ul className="simple-list">
            {properties.docs.map((p: any) => (
              <li key={p.id}>
                {p.title?.en ?? p.title} — <span className="badge">{p.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>My Leads ({enquiries.totalDocs})</h2>
        {enquiries.totalDocs === 0 ? (
          <p className="muted">No leads assigned.</p>
        ) : (
          <ul className="simple-list">
            {enquiries.docs.map((e: any) => (
              <li key={e.id}>
                {e.property?.title?.en ?? e.property?.title ?? 'Property'} —{' '}
                <span className="badge">{e.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>My Viewings ({viewings.totalDocs})</h2>
        {viewings.totalDocs === 0 ? (
          <p className="muted">No viewing requests.</p>
        ) : (
          <ul className="simple-list">
            {viewings.docs.map((v: any) => (
              <li key={v.id}>
                {v.property?.title?.en ?? v.property?.title ?? 'Property'} —{' '}
                <span className="badge">{v.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}