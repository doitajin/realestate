import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { pickLocalized } from '@/i18n/localized'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

const STATUS_BADGE: Record<string, string> = {
  requested: 'badge-info',
  pending_confirmation: 'badge-warning',
  confirmed: 'badge-primary',
  rescheduled: 'badge-warning',
  cancelled: 'badge-error',
  completed: 'badge-success',
  no_show: 'badge-error',
}

export default async function MyViewings({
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
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const { docs, totalPages } = await payload.find({
    collection: 'viewing-requests',
    where: { customer: { equals: user.id } },
    sort: '-requestedDate',
    limit: PAGE_SIZE,
    page,
    depth: 2,
    user,
    locale: locale as any,
  })

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('customer.myViewingsTitle')}
        description={t('customer.viewingsSubtitle')}
        actions={
          <Link href={lpath('/properties')} className="btn btn-primary btn-sm">
            {t('forms.bookViewing', { defaultValue: 'Book viewing' })}
          </Link>
        }
      />

      {docs.length === 0 ? (
        <EmptyState
          title={t('customer.noViewings')}
          description={t('customer.noViewingsDesc')}
          action={{ href: lpath('/properties'), label: t('customer.browseProperties') }}
        />
      ) : (
        <div className="overflow-x-auto rounded-box border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>{t('agent.defaultProperty', { defaultValue: 'Property' })}</th>
                <th>{t('forms.scheduledDateTime', { defaultValue: 'Scheduled date & time' })}</th>
                <th>{t('forms.assignedAgent', { defaultValue: 'Assigned agent' })}</th>
                <th>{t('forms.status', { defaultValue: 'Status' })}</th>
                <th className="text-right">{t('common.viewAll')}</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((v: any) => {
                const prop = v.property
                const title = pickLocalized(prop?.title, locale) || t('agent.defaultProperty')
                return (
                  <tr key={v.id} className="border-b border-base-300">
                    <td>
                      <Link href={lpath(`/dashboard/customer/viewings/${v.id}`)} className="font-semibold text-base-content hover:text-primary">
                        {title}
                      </Link>
                      {prop?.location?.name && (
                        <div className="text-sm text-base-content/70">{pickLocalized(prop.location.name, locale)}</div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-base-content">
                        {new Date(v.requestedDate).toLocaleDateString(locale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-sm text-base-content/70">
                        {new Date(v.requestedDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span className="font-medium text-base-content">
                        {v.assignedAgent?.name ?? t('forms.assignedAgentFallback', { defaultValue: 'Assigned agent' })}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-sm ${STATUS_BADGE[v.status] ?? 'badge-ghost'}`}>
                        {t(`status.${v.status}` as any) || v.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <Link href={lpath(`/dashboard/customer/viewings/${v.id}`)} className="btn btn-ghost btn-sm">
                        {t('forms.viewDetails', { defaultValue: 'View details' })}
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
          basePath={lpath('/dashboard/customer/viewings')}
          params={sp as Record<string, string>}
        />
      </div>
    </div>
  )
}
