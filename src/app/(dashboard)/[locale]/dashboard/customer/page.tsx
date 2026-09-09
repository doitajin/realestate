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
import { DashboardSection } from '@/components/DashboardSection'
import { EmptyState } from '@/components/EmptyState'
import { DataRightsCard } from '@/components/DataRightsCard'

export const dynamic = 'force-dynamic'

const STATUS_BADGE: Record<string, string> = {
  new: 'text-info',
  contacted: 'text-warning',
  qualified: 'text-warning',
  viewing_requested: 'text-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'text-success',
  lost: 'text-error',
  requested: 'text-info',
  pending_confirmation: 'text-warning',
  confirmed: 'badge-primary',
  completed: 'text-success',
  cancelled: 'text-error',
  no_show: 'text-error',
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

  const profile = await payload
    .findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true })
    .catch(() => null)

  const [enquiries, viewings, favorites] = await Promise.all([
    payload.find({ collection: 'enquiries', where: { customer: { equals: user.id } }, limit: 10, depth: 1, locale: locale as any }),
    payload.find({ collection: 'viewing-requests', where: { customer: { equals: user.id } }, limit: 10, depth: 1, locale: locale as any }),
    payload.find({ collection: 'favorites', where: { customer: { equals: user.id } }, depth: 2, limit: 20, locale: locale as any }),
  ])

  // ---- Property preference matching ----
  // Free-text locations are matched against both the catalogued `locations`
  // names and the free-text `address.city`, since customers type either.
  const prefs = profile as any
  const prefLocations: string[] = Array.isArray(prefs?.preferredLocations)
    ? prefs.preferredLocations.filter((l: unknown) => typeof l === 'string' && l.trim())
    : []
  const hasPrefs =
    !!prefs?.buyRentPreference ||
    prefs?.budgetMin != null ||
    prefs?.budgetMax != null ||
    prefLocations.length > 0

  let matches: { docs: any[]; totalDocs: number } | null = null
  if (hasPrefs) {
    const and: any[] = [{ status: { equals: 'published' } }]
    if (prefs.buyRentPreference === 'buy') and.push({ purpose: { equals: 'sale' } })
    else if (prefs.buyRentPreference === 'rent') and.push({ purpose: { in: ['rent', 'lease'] } })
    if (prefs.budgetMin != null) and.push({ price: { greater_than_equal: Number(prefs.budgetMin) } })
    if (prefs.budgetMax != null) and.push({ price: { less_than_equal: Number(prefs.budgetMax) } })
    if (prefLocations.length) {
      const locs = await payload
        .find({
          collection: 'locations',
          where: { or: prefLocations.map((l) => ({ name: { like: l.trim() } })) },
          limit: 50,
          depth: 0,
          locale: locale as any,
        })
        .catch(() => ({ docs: [] as any[] }))
      const locationConditions: any[] = [
        ...locs.docs.map((l: any) => ({ location: { equals: l.id } })),
        ...prefLocations.map((l) => ({ 'address.city': { like: l.trim() } })),
      ]
      if (locationConditions.length) and.push({ or: locationConditions })
    }
    matches = await payload
      .find({
        collection: 'properties',
        where: { and },
        limit: 4,
        depth: 1,
        sort: '-createdAt',
        locale: locale as any,
      })
      .catch(() => null)
  }

  const favDocs: any[] = Array.from(
    new Map((favorites.docs as any[]).map((f) => [f.property.id, f.property])).values(),
  ).filter(Boolean)

  const viewAll = (href: string) => (
    <Link href={href} className="btn btn-ghost btn-sm">
      {t('common.viewAll')}
    </Link>
  )

  return (
    <>
      <PageHeader title={t('customer.myAccount')} description={t('customer.welcome', { name: user.name })} />

      <StatGrid>
        <StatCard label={t('customer.savedProperties')} value={favDocs.length} href={lpath('/favorites')} />
        <StatCard label={t('customer.enquiries')} value={enquiries.totalDocs} href={lpath('/dashboard/customer/enquiries')} />
        <StatCard label={t('customer.viewings')} value={viewings.totalDocs} href={lpath('/dashboard/customer/viewings')} />
      </StatGrid>

      <DashboardSection
        title={t('customer.prefMatchesTitle')}
        description={t('customer.prefMatchesSubtitle')}
        actions={
          <Link href={lpath('/dashboard/customer/profile')} className="btn btn-ghost btn-sm">
            {t('customer.editPreferences')}
          </Link>
        }
      >
        {!hasPrefs ? (
          <EmptyState
            title={t('customer.noPreferencesTitle')}
            description={t('customer.noPreferencesDesc')}
            action={{ href: lpath('/dashboard/customer/profile'), label: t('customer.editPreferences') }}
          />
        ) : !matches || matches.totalDocs === 0 ? (
          <EmptyState
            title={t('customer.noMatchesTitle')}
            description={t('customer.noMatchesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
          />
        ) : (
          <ul className="dash-list">
            {matches.docs.map((p: any) => (
              <li key={p.id}>
                <Link href={lpath(`/properties/${p.slug}`)} className="dash-list-title link link-hover">
                  {pickLocalized(p.title, locale)}
                </Link>
                <span className="dash-list-meta">{formatPrice(p.price, p.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection title={t('customer.myFavorites')} actions={viewAll(lpath('/favorites'))}>
        {favDocs.length === 0 ? (
          <EmptyState
            title={t('customer.noSavedProperties')}
            description={t('customer.noSavedPropertiesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
          />
        ) : (
          <ul className="dash-list">
            {favDocs.map((p: any) => (
              <li key={p.id}>
                <Link href={lpath(`/properties/${p.slug}`)} className="dash-list-title link link-hover">
                  {pickLocalized(p.title, locale)}
                </Link>
                <span className="dash-list-meta">{formatPrice(p.price, p.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection
        title={t('customer.myEnquiries')}
        actions={viewAll(lpath('/dashboard/customer/enquiries'))}
      >
        {enquiries.totalDocs === 0 ? (
          <EmptyState
            title={t('customer.noEnquiries')}
            description={t('customer.noEnquiriesDesc')}
            action={{ href: lpath('/properties'), label: t('customer.findProperty') }}
          />
        ) : (
          <ul className="dash-list">
            {enquiries.docs.map((e: any) => (
              <li key={e.id}>
                <span className="dash-list-title">
                  {pickLocalized(e.property?.title, locale) || t('customer.defaultProperty')}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
                  {t(`status.${e.status}` as any) || e.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection title={t('customer.myViewingsTitle')} actions={viewAll(lpath('/dashboard/customer/viewings'))}>
        {viewings.totalDocs === 0 ? (
          <EmptyState
            title={t('customer.noViewings')}
            description={t('customer.noViewingsDesc')}
            action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
          />
        ) : (
          <ul className="dash-list">
            {viewings.docs.map((v: any) => (
              <li key={v.id}>
                <span className="dash-list-title">
                  {pickLocalized(v.property?.title, locale) || t('customer.defaultProperty')}
                </span>
                <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>
                  {t(`status.${v.status}` as any) || v.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DataRightsCard deletionRequestedAt={(profile as any)?.deletionRequestedAt ?? null} />

      <form action="/api/logout" method="post">
        <button className="btn btn-ghost btn-sm" type="submit">
          {t('common.logout')}
        </button>
      </form>
    </>
  )
}
