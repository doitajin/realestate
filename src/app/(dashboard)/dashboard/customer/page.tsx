import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function CustomerDashboard() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const [enquiries, viewings, favorites] = await Promise.all([
    payload.find({ collection: 'enquiries', where: { customer: { equals: user.id } }, limit: 10, depth: 1 }),
    payload.find({ collection: 'viewing-requests', where: { customer: { equals: user.id } }, limit: 10, depth: 1 }),
    payload.find({ collection: 'favorites', where: { customer: { equals: user.id } }, depth: 2, limit: 20 }),
  ])

  const favDocs: any[] = (favorites.docs as any[]).map((f) => f.property).filter(Boolean)

  return (
    <div className="dashboard">
      <h1>My Account</h1>
      <p className="muted">Welcome, {user.name}.</p>

      <section className="dashboard-section card bg-base-100 shadow p-4">
        <div className="section-head">
          <h2>My Favorites</h2>
          <Link href="/favorites">View all</Link>
        </div>
        {favDocs.length === 0 ? (
          <p className="muted">You have no saved properties yet.</p>
        ) : (
          <ul className="simple-list">
            {favDocs.map((p: any) => (
              <li key={p.id}>
                <Link href={`/properties/${p.slug}`}>{p.title?.en ?? p.title}</Link>
                <span className="muted"> · {formatPrice(p.price, p.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dashboard-section card bg-base-100 shadow p-4 mt-4">
        <h2>My Enquiries</h2>
        {enquiries.totalDocs === 0 ? (
          <p className="muted">No enquiries yet.</p>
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
        <div className="section-head">
          <h2>My Viewing Requests</h2>
          <Link href="/dashboard/customer/viewings">View all</Link>
        </div>
        {viewings.totalDocs === 0 ? (
          <p className="muted">No viewing requests yet.</p>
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

      <form action="/api/logout" method="post">
        <button className="btn btn-ghost btn-sm" type="submit">
          Log out
        </button>
      </form>
    </div>
  )
}
