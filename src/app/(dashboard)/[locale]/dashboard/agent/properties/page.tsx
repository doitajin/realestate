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
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { SubmitPropertyButton } from '@/components/agent/SubmitPropertyButton'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-ghost',
  pending_review: 'badge-warning',
  approved: 'badge-info',
  published: 'badge-success',
  reserved: 'badge-primary',
  sold: 'badge-secondary',
  rented: 'badge-secondary',
  expired: 'badge-ghost',
  rejected: 'badge-error',
  archived: 'badge-ghost',
}

const PROPERTY_STATUSES = ['draft', 'pending_review', 'approved', 'published', 'reserved', 'sold', 'rented', 'expired', 'rejected', 'archived'] as const

export default async function AgentPropertiesPage({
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
  const { user } = await payload.auth({ headers: await headers() })
  await loadCurrencyConfig()
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin'))
    redirect(lpath('/login'))

  const sp = await searchParams
  const status = typeof sp.status === 'string' ? sp.status : ''
  const purpose = typeof sp.purpose === 'string' ? sp.purpose : ''
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const where: Record<string, any> = { assignedAgent: { equals: user.id } }
  if (status) where.status = { equals: status }
  if (purpose) where.purpose = { equals: purpose }

  const result = await payload
    .find({ collection: 'properties', where, depth: 1, limit: PAGE_SIZE, page, sort: '-updatedAt', user, locale: locale as any })
    .catch(() => ({ docs: [] as any[], totalDocs: 0, totalPages: 0, page: 1 }))

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('agent.myPropertiesTitle')}
        description={`${result.totalDocs} ${t('agent.assignedListings', { defaultValue: 'assigned property listings' })}`}
        actions={
          <a href="/admin/collections/properties/create" target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
            {t('agent.newProperty')}
          </a>
        }
      />

      <section className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <form method="get" className="flex flex-wrap items-end gap-4">
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.status', { defaultValue: 'Status' })}</legend>
              <select name="status" defaultValue={status} className="select select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                {PROPERTY_STATUSES.map((v) => (
                  <option key={v} value={v}>
                    {t(`status.${v}` as any) || v}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset className="w-full sm:w-48">
              <legend className="fieldset-legend">{t('forms.purpose', { defaultValue: 'Purpose' })}</legend>
              <select name="purpose" defaultValue={purpose} className="select select-bordered w-full">
                <option value="">{t('common.all', { defaultValue: 'All' })}</option>
                <option value="sale">{t('purpose.sale', { defaultValue: 'For Sale' })}</option>
                <option value="rent">{t('purpose.rent', { defaultValue: 'For Rent' })}</option>
              </select>
            </fieldset>
            <button type="submit" className="btn btn-primary">
              {t('common.filter')}
            </button>
          </form>
        </div>
      </section>

      {result.totalDocs === 0 ? (
        <EmptyState
          title={t('agent.noProperties')}
          description={t('agent.noPropertiesDesc', { defaultValue: 'You currently have no properties assigned under this filter.' })}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>{t('agent.defaultProperty', { defaultValue: 'Property' })}</th>
                <th>{t('forms.typePurpose', { defaultValue: 'Type & purpose' })}</th>
                <th>{t('forms.location', { defaultValue: 'Location' })}</th>
                <th>{t('forms.price', { defaultValue: 'Price' })}</th>
                <th>{t('forms.status', { defaultValue: 'Status' })}</th>
                <th>{t('forms.updated', { defaultValue: 'Updated' })}</th>
                <th className="text-right">{t('common.viewAll')}</th>
              </tr>
            </thead>
            <tbody>
              {result.docs.map((p: any) => (
                <tr key={p.id} className="border-b border-base-300">
                  <td>
                    <Link href={lpath(`/properties/${p.slug}`)} className="font-semibold text-base-content hover:text-primary">
                      {pickLocalized(p.title, locale)}
                    </Link>
                  </td>
                  <td>
                    <div className="font-semibold text-base-content">
                      {p.purpose === 'rent'
                        ? t('purpose.rent', { defaultValue: 'For Rent' })
                        : t('purpose.sale', { defaultValue: 'For Sale' })}
                    </div>
                    {p.propertyType?.name && (
                      <div className="text-sm text-base-content/70">{pickLocalized(p.propertyType.name, locale)}</div>
                    )}
                  </td>
                  <td className="text-base-content/70">
                    {pickLocalized(p.location?.name, locale) || '—'}
                  </td>
                  <td>
                    <span className="font-bold text-primary">
                      {formatPrice(p.price, p.currency)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-sm ${STATUS_BADGE[p.status] ?? 'badge-ghost'}`}>
                      {t(`status.${p.status}` as any) || p.status}
                    </span>
                  </td>
                  <td className="text-base-content/70">
                    {new Date(p.updatedAt).toLocaleDateString(locale)}
                  </td>
                  <td className="text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link href={lpath(`/properties/${p.slug}`)} className="btn btn-ghost btn-sm">
                        {t('forms.view', { defaultValue: 'View' })}
                      </Link>
                      <a href={`/admin/collections/properties/${p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                        {t('forms.edit', { defaultValue: 'Edit' })} ↗
                      </a>
                      {(p.status === 'draft' || p.status === 'rejected') && (
                        <SubmitPropertyButton id={p.id} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination
          page={result.page ?? 1}
          totalPages={result.totalPages}
          basePath={lpath('/dashboard/agent/properties')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
