import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { formatPrice, loadCurrencyConfig } from '@/lib/format'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { EmptyState } from '@/components/EmptyState'

export const dynamic = 'force-dynamic'

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
  requested: 'badge-info',
  pending_confirmation: 'badge-warning',
  confirmed: 'badge-primary',
  completed: 'badge-success',
  cancelled: 'badge-error',
  no_show: 'badge-error',
}

export default async function CustomerDashboard() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  await loadCurrencyConfig()
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const [enquiries, viewings, favorites] = await Promise.all([
    payload.find({ collection: 'enquiries', where: { customer: { equals: user.id } }, limit: 10, depth: 1 }),
    payload.find({ collection: 'viewing-requests', where: { customer: { equals: user.id } }, limit: 10, depth: 1 }),
    payload.find({ collection: 'favorites', where: { customer: { equals: user.id } }, depth: 2, limit: 20 }),
  ])

  const favDocs: any[] = (favorites.docs as any[]).map((f) => f.property).filter(Boolean)

  return (
    <div className="space-y-8">
      <PageHeader title="My Account" description={`Welcome, ${user.name}.`} />

      <StatGrid>
        <StatCard label="Saved properties" value={favDocs.length} href={lpath("/favorites")} />
        <StatCard label="Enquiries" value={enquiries.totalDocs} href={lpath("/dashboard/customer/enquiries")} />
        <StatCard label="Viewings" value={viewings.totalDocs} href={lpath("/dashboard/customer/viewings")} />
      </StatGrid>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">My Favorites</h2>
          <Link href={lpath("/favorites")} className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>
        {favDocs.length === 0 ? (
          <EmptyState
            title="No saved properties yet"
            description="Browse listings and tap the heart to save homes you love."
            action={{ href: lpath('/properties'), label: 'Browse properties' }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {favDocs.map((p: any) => (
              <li key={p.id} className="list-row">
                <Link href={`/properties/${p.slug}`} className="font-semibold text-base-content hover:text-primary">
                  {p.title?.en ?? p.title}
                </Link>
                <span className="text-base-content/70"> · {formatPrice(p.price, p.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">My Enquiries</h2>
          <Link href={lpath("/dashboard/customer/enquiries")} className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>
        {enquiries.totalDocs === 0 ? (
          <EmptyState
            title="No enquiries yet"
            description="When you message an agent about a property, it will show up here."
            action={{ href: lpath('/properties'), label: 'Find a property' }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {enquiries.docs.map((e: any) => (
              <li key={e.id} className="list-row">
                <span className="text-base-content">
                  {e.property?.title?.en ?? e.property?.title ?? 'Property'} —{' '}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>{e.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">My Viewing Requests</h2>
          <Link href={lpath("/dashboard/customer/viewings")} className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>
        {viewings.totalDocs === 0 ? (
          <EmptyState
            title="No viewing requests yet"
            description="Schedule a viewing from any property page to meet the agent in person."
            action={{ href: lpath('/properties'), label: 'Browse properties' }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {viewings.docs.map((v: any) => (
              <li key={v.id} className="list-row">
                <span className="text-base-content">
                  {v.property?.title?.en ?? v.property?.title ?? 'Property'} —{' '}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>{v.status}</span>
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
