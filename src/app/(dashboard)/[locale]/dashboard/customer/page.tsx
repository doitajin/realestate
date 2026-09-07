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
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  await loadCurrencyConfig()
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const [enquiries, viewings, favorites] = await Promise.all([
    payload.find({ collection: 'enquiries', where: { customer: { equals: user.id } }, limit: 10, depth: 1, locale: locale as any }),
    payload.find({ collection: 'viewing-requests', where: { customer: { equals: user.id } }, limit: 10, depth: 1, locale: locale as any }),
    payload.find({ collection: 'favorites', where: { customer: { equals: user.id } }, depth: 2, limit: 20, locale: locale as any }),
  ])

  const favDocs: any[] = Array.from(
    new Map((favorites.docs as any[]).map((f) => [f.property.id, f.property])).values(),
  ).filter(Boolean)

  return (
    <div className="space-y-8">
      <PageHeader title={t('customer.myAccount')} description={t('customer.welcome', { name: user.name })} />

      <StatGrid>
        <StatCard label={t('customer.savedProperties')} value={favDocs.length} href={lpath('/favorites')} />
        <StatCard label={t('customer.enquiries')} value={enquiries.totalDocs} href={lpath('/dashboard/customer/enquiries')} />
        <StatCard label={t('customer.viewings')} value={viewings.totalDocs} href={lpath('/dashboard/customer/viewings')} />
      </StatGrid>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">{t('customer.myFavorites')}</h2>
          <Link href={lpath('/favorites')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        </div>
        {favDocs.length === 0 ? (
          <EmptyState
            title={t('customer.noSavedProperties')}
            description={t('customer.noSavedPropertiesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {favDocs.map((p: any) => (
              <li key={p.id} className="list-row">
                <Link href={lpath(`/properties/${p.slug}`)} className="font-semibold text-base-content hover:text-primary">
                  {pickLocalized(p.title, locale)}
                </Link>
                <span className="text-base-content/70"> · {formatPrice(p.price, p.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">{t('customer.myEnquiries')}</h2>
          <Link href={lpath('/dashboard/customer/enquiries')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        </div>
        {enquiries.totalDocs === 0 ? (
          <EmptyState
            title={t('customer.noEnquiries')}
            description={t('customer.noEnquiriesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.findProperty') }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {enquiries.docs.map((e: any) => (
              <li key={e.id} className="list-row">
                <span className="text-base-content">
                  {pickLocalized(e.property?.title, locale) || t('customer.defaultProperty')} —{' '}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
                  {t(`status.${e.status}` as any) || e.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">{t('customer.myViewingsTitle')}</h2>
          <Link href={lpath('/dashboard/customer/viewings')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        </div>
        {viewings.totalDocs === 0 ? (
          <EmptyState
            title={t('customer.noViewings')}
            description={t('customer.noViewingsDesc')}
            action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
          />
        ) : (
          <ul className="list bg-base-100 rounded-box shadow-sm">
            {viewings.docs.map((v: any) => (
              <li key={v.id} className="list-row">
                <span className="text-base-content">
                  {pickLocalized(v.property?.title, locale) || t('customer.defaultProperty')} —{' '}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>
                  {t(`status.${v.status}` as any) || v.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action="/api/logout" method="post">
        <button className="btn btn-ghost btn-sm" type="submit">
          {t('common.logout')}
        </button>
      </form>
    </div>
  )
}
