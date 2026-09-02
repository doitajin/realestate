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
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_BADGE: Record<string, string> = {
  new: 'badge-info',
  contacted: 'badge-warning',
  qualified: 'badge-warning',
  viewing_requested: 'badge-warning',
  viewing_scheduled: 'badge-primary',
  negotiating: 'badge-primary',
  converted: 'badge-success',
  lost: 'badge-error',
}

export default async function MyEnquiries({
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

  const { docs, totalPages } = await payload.find({
    collection: 'enquiries',
    where: { customer: { equals: user.id } },
    sort: '-createdAt',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
    locale: locale as any,
  })

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('customer.enquiriesTitle')}
        description={t('customer.enquiriesSubtitle')}
        actions={
          <Link href={lpath('/properties')} className="btn btn-primary btn-sm">
            {t('customer.browseProperties')}
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title={t('customer.noEnquiries')}
          description={t('customer.noEnquiriesDesc')}
          action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>{t('customer.defaultProperty')}</th>
                <th>{t('forms.reference', { defaultValue: 'Reference' })}</th>
                <th>{t('customer.assignedAgent', { defaultValue: 'Assigned Agent' })}</th>
                <th>{t('customer.status', { defaultValue: 'Status' })}</th>
                <th>{t('customer.dateSent', { defaultValue: 'Date Sent' })}</th>
                <th className="text-right">{t('common.viewAll')}</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((e: any) => {
                const prop = e.property
                const title = pickLocalized(prop?.title, locale) || t('customer.defaultProperty')
                return (
                  <tr key={e.id} className="border-b border-base-300">
                    <td>
                      <Link href={lpath(`/dashboard/customer/enquiries/${e.id}`)} className="font-semibold text-base-content hover:text-primary">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="text-sm text-base-content/70">{pickLocalized(prop.location.name, locale)}</div>
                      )}
                    </td>
                    <td>
                      <span className="font-mono text-sm text-base-content/70">
                        {e.reference ?? `ENQ-${e.id}`}
                      </span>
                    </td>
                    <td>
                      <span className="font-semibold text-base-content">
                        {e.assignedAgent?.name ?? t('customer.assignedAgentFallback', { defaultValue: 'Assigned Agent' })}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-sm ${STATUS_BADGE[e.status] ?? 'badge-ghost'}`}>
                        {t(`status.${e.status}` as any) || e.status}
                      </span>
                    </td>
                    <td className="text-base-content/70">
                      {new Date(e.createdAt).toLocaleDateString(locale)}
                    </td>
                    <td className="text-right">
                      <Link href={lpath(`/dashboard/customer/enquiries/${e.id}`)} className="btn btn-ghost btn-sm">
                        {t('customer.viewThread', { defaultValue: 'View thread' })}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination
          page={page}
          totalPages={totalPages}
          basePath={lpath('/dashboard/customer/enquiries')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
