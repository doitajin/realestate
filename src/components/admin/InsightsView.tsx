import type { Payload } from 'payload'
import Link from 'next/link'
import { headers } from 'next/headers'

import {
  BarChartCard,
  DonutChart,
  StatTile,
  TrendChart,
} from '@/components/admin/insights/Charts'
import { authenticate } from '@/lib/auth'
import { getAdminInsights, INSIGHT_LABELS, type InsightLabelKey } from '@/lib/admin/insights'

/**
 * Custom Payload admin root view: `/admin/insights`.
 *
 * Rendered as a React Server Component (registered in `payload.config.ts`
 * under `admin.components.views.insights`), so all aggregation happens on the
 * server through the local API and only the small chart series cross the
 * boundary into the client chart components.
 */

type InsightUser = { id?: number | string; role?: string } | null | undefined

type InsightsViewProps = {
  payload?: Payload
  /** Not supplied by Payload 3 for custom root views — kept for forward compat. */
  user?: InsightUser
  locale?: { code?: string }
  i18n?: { language?: string }
  initPageResult?: { req?: { user?: InsightUser } }
}

async function resolvePayload(maybePayload?: Payload): Promise<Payload> {
  if (maybePayload) return maybePayload
  const { getPayload } = await import('payload')
  const config = await (await import('@/payload.config')).default
  return getPayload({ config })
}

/**
 * Payload 3 passes `req.user` to the admin *template*, not to custom root
 * views, so `props.user` is undefined here. Fall back to the request on
 * `initPageResult`, then to the same session helper the frontend dashboards
 * use.
 */
async function resolveUser(props: InsightsViewProps, payload: Payload): Promise<InsightUser> {
  if (props.user?.role) return props.user
  if (props.initPageResult?.req?.user?.role) return props.initPageResult.req.user
  const { user } = await authenticate(payload, await headers())
  return user as InsightUser
}

export default async function InsightsView(props: InsightsViewProps) {
  const locale = props.locale?.code === 'ar' || props.i18n?.language === 'ar' ? 'ar' : 'en'
  const t = (key: InsightLabelKey) => INSIGHT_LABELS[locale][key]

  const payload = await resolvePayload(props.payload)
  const user = await resolveUser(props, payload)
  const role = user?.role

  const shell: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  }

  if (role !== 'admin' && role !== 'super_admin') {
    return (
      <div style={shell}>
        <div
          style={{
            background: 'var(--theme-elevation-0)',
            border: '1px solid var(--theme-border-color)',
            borderRadius: 4,
            padding: '1.5rem',
            color: 'var(--theme-text)',
          }}
        >
          {t('notAuthorized')}
        </div>
      </div>
    )
  }

  const data = await getAdminInsights(payload, user as never, locale)

  const grid: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1rem',
  }

  return (
    <div style={shell}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: 'var(--theme-text)' }}>
            {t('title')}
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: 13, color: 'var(--theme-elevation-600)' }}>
            {t('subtitle')}
          </p>
        </div>
        <Link
          href={`/${locale}/dashboard/admin/reports`}
          prefetch={false}
          style={{ fontSize: 13, color: 'var(--theme-text)', textDecoration: 'underline' }}
        >
          {locale === 'ar' ? 'فتح التقارير الكاملة ←' : 'Open full reports →'}
        </Link>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
        }}
      >
        <StatTile label={t('totalProperties')} value={data.totals.properties} />
        <StatTile label={t('published')} value={data.totals.published} />
        <StatTile label={t('leads')} value={data.totals.enquiries} />
        <StatTile label={t('viewings')} value={data.totals.viewings} />
        <StatTile label={t('users')} value={data.totals.users} />
        <StatTile label={t('agents')} value={data.totals.agents} />
      </div>

      <div style={grid}>
        <DonutChart
          title={t('propertyStatus')}
          data={data.propertyStatus}
          emptyMessage={t('noData')}
        />
        <DonutChart
          title={t('propertyPurpose')}
          data={data.propertyPurpose}
          emptyMessage={t('noData')}
        />
        <BarChartCard
          title={t('leadStatus')}
          data={data.leadStatus}
          valueLabel={t('count')}
          emptyMessage={t('noData')}
          horizontal
        />
        <BarChartCard
          title={t('viewingStatus')}
          data={data.viewingStatus}
          valueLabel={t('count')}
          emptyMessage={t('noData')}
          horizontal
        />
        <BarChartCard
          title={t('userRoles')}
          data={data.userRoles}
          valueLabel={t('count')}
          emptyMessage={t('noData')}
        />
      </div>

      <TrendChart
        title={t('trends')}
        data={data.trends}
        series={[
          { key: 'properties', label: t('properties') },
          { key: 'enquiries', label: t('enquiries') },
          { key: 'viewings', label: t('viewings') },
          { key: 'users', label: t('users') },
        ]}
        emptyMessage={t('noData')}
      />

      <div style={grid}>
        <BarChartCard
          title={t('topLocations')}
          data={data.topLocations}
          valueLabel={t('properties')}
          emptyMessage={t('noData')}
          horizontal
        />
        <BarChartCard
          title={t('topPropertyTypes')}
          data={data.topPropertyTypes}
          valueLabel={t('properties')}
          emptyMessage={t('noData')}
          horizontal
        />
        <BarChartCard
          title={t('topDevelopers')}
          data={data.topDevelopers}
          valueLabel={t('properties')}
          emptyMessage={t('noData')}
          horizontal
        />
      </div>

      <div style={grid}>
        <BarChartCard
          title={t('agentLeads')}
          data={data.agentLeads}
          valueLabel={t('leads')}
          emptyMessage={t('noData')}
          horizontal
        />
        <BarChartCard
          title={t('agentViewings')}
          data={data.agentViewings}
          valueLabel={t('viewings')}
          emptyMessage={t('noData')}
          horizontal
        />
      </div>

      {data.warnings.length > 0 ? (
        <ul style={{ margin: 0, paddingInlineStart: '1.25rem' }}>
          {data.warnings.map((warning) => (
            <li
              key={warning}
              style={{ fontSize: 12, color: 'var(--theme-elevation-600)' }}
            >
              {warning}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export { InsightsView }
