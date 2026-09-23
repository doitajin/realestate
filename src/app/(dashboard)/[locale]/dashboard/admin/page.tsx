import { authenticate, authenticateFirstFactor } from '@/lib/auth'
import { isMfaVerified } from '@/lib/mfaSession'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { UserStatusToggle } from '@/components/UserStatusToggle'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { getSiteBrand } from '@/lib/siteSettings'
import { avatarInitials, avatarUrlFromMedia, type AvatarValue } from '@/lib/avatar'
import { DataTable } from '@/components/DataTable'
import { Pagination } from '@/components/Pagination'
import nextDynamic from 'next/dynamic'
import { type ColumnDef, toExportColumns, toExportRows } from '@/lib/dataTable'
import { lastMonths } from '@/lib/chartData'
import { PROPERTY_STATUSES, LEAD_STATUSES, VIEWING_STATUSES } from '@/lib/dashboard'

const ChartSkeleton = () => (
  <div className="card bg-base-100 p-6 shadow-soft h-[340px] animate-pulse">
    <div className="skeleton h-5 w-44 mb-4"></div>
    <div className="skeleton h-56 w-full"></div>
  </div>
)

const TrendChart = nextDynamic(
  () => import('@/components/charts/TrendChart').then((mod) => mod.TrendChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
)
const BreakdownChart = nextDynamic(
  () => import('@/components/charts/BreakdownChart').then((mod) => mod.BreakdownChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
)
const BarChartCard = nextDynamic(
  () => import('@/components/charts/BarChartCard').then((mod) => mod.BarChartCard),
  { ssr: false, loading: () => <ChartSkeleton /> },
)

export const dynamic = 'force-dynamic'

const USERS_PER_PAGE = 25

type Status = 'pending' | 'active' | 'suspended' | 'disabled'

async function toggleUserStatus(id: number, next: 'active' | 'suspended') {
  'use server'
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    throw new Error('Not authorized.')
  }
  if (next !== 'active') {
    const sa = await payload.find({
      collection: 'users',
      where: { role: { equals: 'super_admin' }, status: { equals: 'active' } },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })
    const target = await payload
      .findByID({ collection: 'users', id, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (target?.role === 'super_admin' && sa.totalDocs <= 1) {
      throw new Error('Cannot suspend the only active super admin.')
    }
  }
  await payload.update({ collection: 'users', id, data: { status: next }, overrideAccess: true })
}

const statusBadge: Record<string, string> = {
  active: 'text-success',
  pending: 'text-info',
  suspended: 'text-warning',
  disabled: 'text-error',
}

const roleBadge: Record<string, string> = {
  super_admin: 'badge-secondary',
  admin: 'badge-primary',
  agent: 'badge-accent',
  customer: 'badge-ghost',
}

const SECURITY_ACTIONS = [
  'user_suspended',
  'user_reactivated',
  'role_changed',
  'role_created',
  'role_updated',
  'role_deleted',
  'permission_changed',
  'settings_changed',
]

export default async function SuperAdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; sort?: string }>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticateFirstFactor(payload, await headers())
  const locale = await getLocale()
  const t = await getTranslations({ locale, namespace: 'dashboard' })
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  if (user.mfaEnabled && !isMfaVerified(user, await headers(), payload.secret)) {
    redirect(lpath('/dashboard/mfa'))
  }

  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const userRes = await payload.find({
    collection: 'users',
    limit: USERS_PER_PAGE,
    page,
    sort: sp.sort || '-createdAt',
    depth: 1,
    overrideAccess: true,
    // users.name / phone are localized — without an explicit locale Payload
    // falls back to 'en', so Arabic admins would see English names.
    locale: locale as any,
  })
  const userList = userRes.docs
  const totalUsers = userRes.totalDocs
  const totalPages = userRes.totalPages

  const canEdit = user.role === 'super_admin' || user.role === 'admin'

  const columns: ColumnDef<any>[] = [
    {
      id: 'user',
      header: 'User',
      sortKey: 'name',
      cell: (u) => {
        const avatarUrl = avatarUrlFromMedia(u.avatar as AvatarValue)
        return (
          <div className="dash-user">
            <div className="dash-user-avatar">
              {avatarUrl ? <img src={avatarUrl} alt={u.name} /> : avatarInitials(u.name)}
            </div>
            <div>
              <div className="font-bold text-base-content">{u.name || '—'}</div>
              <div className="dash-list-meta">{u.email}</div>
            </div>
          </div>
        )
      },
      exportValue: (u) => u.name || '',
    },
    {
      id: 'role',
      header: 'Role',
      sortKey: 'role',
      cell: (u) => <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>,
      exportValue: (u) => u.role || '',
    },
    {
      id: 'status',
      header: 'Status',
      sortKey: 'status',
      cell: (u) => <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>,
      exportValue: (u) => u.status || '',
    },
    {
      id: 'lastLogin',
      header: 'Last login',
      sortKey: 'lastLoginAt',
      cell: (u) => (
        <span className="dash-list-meta whitespace-nowrap">
          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
        </span>
      ),
      exportValue: (u) => (u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'),
    },
    {
      header: 'Action',
      align: 'right',
      cell: (u) => (
        <div className="flex items-center justify-end gap-2">
          {canEdit && (
            <Link
              href={`/admin/collections/users/${u.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-xs btn-ghost"
            >
              Edit
            </Link>
          )}
          <UserStatusToggle userId={Number(u.id)} currentStatus={u.status} onToggle={toggleUserStatus} />
        </div>
      ),
    },
  ]

  const audit = await payload
    .find({
      collection: 'audit-logs' as any,
      limit: 30,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
      // `audit-logs` is not localized, but the joined `actor` is a user and
      // users.name is localized.
      locale: locale as any,
    })
    .then((r) => r.docs)
    .catch(() => [] as any[])

  const securityEvents = audit.filter((a) => SECURITY_ACTIONS.includes(a.action))
  const activeAdmins = userList.filter(
    (u: any) => (u.role === 'admin' || u.role === 'super_admin') && u.status === 'active',
  ).length

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  // ---- Chart datasets (aggregated server-side) ----
  // COUNT(*) per bucket via payload.count instead of fetching every row
  // (F4: the old limit:2000 finds were a memory/DoS amplifier as data grows).
  const months = lastMonths(6, locale)
  const monthRanges = months.map((m) => {
    const [y, mo] = m.key.split('-').map(Number)
    return { key: m.key, start: new Date(y, mo - 1, 1), end: new Date(y, mo, 1) }
  })

  const countByStatus = async (
    collection: string,
    statuses: readonly string[],
  ): Promise<{ label: string; value: number }[]> =>
    Promise.all(
      statuses.map((s) =>
        payload
          .count({ collection: collection as any, where: { status: { equals: s } } })
          .then((r) => ({ label: s, value: r.totalDocs }))
          .catch(() => ({ label: s, value: 0 })),
      ),
    )

  const [signupCounts, propertyStatusAll, leadStatusAll, viewingStatusAll] = await Promise.all([
    Promise.all(
      monthRanges.map((r) =>
        payload
          .count({
            collection: 'users',
            where: {
              createdAt: {
                greater_than_equal: r.start.toISOString(),
                less_than: r.end.toISOString(),
              },
            },
          })
          .then((r2) => r2.totalDocs)
          .catch(() => 0),
      ),
    ),
    countByStatus('properties', PROPERTY_STATUSES),
    countByStatus('enquiries', LEAD_STATUSES),
    countByStatus('viewing-requests', VIEWING_STATUSES),
  ])

  const signupTrend = months.map((m, i) => ({ label: m.label, value: signupCounts[i] }))

  // Only non-empty buckets appear, matching the previous in-memory groupCount().
  const propertyStatus = propertyStatusAll
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)
  const leadStatus = leadStatusAll.filter((s) => s.value > 0).sort((a, b) => b.value - a.value)
  const viewingStatus = viewingStatusAll
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)

  return (
    <>
      <PageHeader
        title="Control Center"
        description={`Super Admin overview · Signed in as ${user.role.replace('_', ' ')}`}
      />

      <StatGrid>
        <StatCard label="Total users" value={totalUsers} accent="primary" />
        <StatCard label="Active admins" value={activeAdmins} accent="info" />
        <StatCard label="Audit entries" value={audit.length} />
      </StatGrid>

      {/* Quick Action Matrix */}
      <DashboardSection title="Admin Management Tools">
        <div className="dash-panel">
          <div className="dash-actions">
            {[
              { href: lpath('/dashboard/admin/reports'), label: 'Reports & Analytics', icon: '📊' },
              { href: '/admin/globals/site-settings', label: 'Site Settings', icon: '⚙️', external: true },
              { href: lpath('/dashboard/admin/notification-templates'), label: 'Notification Templates', icon: '🔔' },
              { href: lpath('/dashboard/admin/reviews'), label: 'Review Moderation', icon: '⭐' },
              { href: lpath('/dashboard/mfa'), label: 'MFA Settings', icon: '🔐' },
              { href: '/admin/collections/audit-logs', label: 'Audit Logs', icon: '📋', external: true },
            ].map((a) => (
              <Link
                key={a.href + a.label}
                href={a.href}
                target={a.external ? '_blank' : undefined}
                rel={a.external ? 'noreferrer' : undefined}
                className="dash-action"
              >
                <span aria-hidden>{a.icon}</span>
                {a.label}
              </Link>
            ))}
          </div>
        </div>
      </DashboardSection>

      {/* Insights & Analytics */}
      <DashboardSection title={t('admin.insightsTitle')}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TrendChart title={t('admin.userSignups')} subtitle={t('admin.last6Months')} data={signupTrend} valueLabel="Signups" />
          <BreakdownChart title={t('admin.propertiesByStatus')} data={propertyStatus} />
          <BarChartCard title={t('admin.leadPipeline')} data={leadStatus} valueLabel="Leads" />
          <BreakdownChart title={t('admin.viewingRequestsByStatus')} data={viewingStatus} />
        </div>
      </DashboardSection>

      {/* User Management */}
      <DashboardSection
        title="User Management"
        description={`${totalUsers} registered users across all roles`}
        actions={<>
          <ExportBar
            filename="users-export"
            title={`${brand} — User Accounts`}
            rows={toExportRows(userList, columns)}
            columns={toExportColumns(columns)}
          />
          <a href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            Open in CMS ↗
          </a>
        </>}
      >
        <DataTable
          docs={userList}
          columns={columns}
          locale={locale}
          rowKey={(u) => u.id}
          sort={{ basePath: lpath('/dashboard/admin'), params: sp as Record<string, string>, current: sp.sort }}
        />

        <div className="flex items-center justify-between mt-4">
          <span className="dash-list-meta">{totalUsers} total users</span>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath={lpath('/dashboard/admin')}
            params={sp as Record<string, string>}
          />
        </div>
      </DashboardSection>

      {/* Security Center */}
      <DashboardSection
        title="Security & Audit Center"
        description="Account verification and event monitoring"
        actions={<span className="badge text-info">{activeAdmins} active admins</span>}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="dash-panel dash-kv">
            <p className="dash-kv-label">Current Account</p>
            <p className="dash-kv-value dash-capitalize">{user.role.replace('_', ' ')}</p>
            <p className="dash-kv-note">
              Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        <div className="dash-subsection">
          <div className="dash-section-head">
            <h3 className="dash-section-title">Recent Security Events</h3>
          </div>
          <SecurityFeed events={securityEvents} />
        </div>
      </DashboardSection>

      {/* Audit Log */}
      <DashboardSection title="Recent Activity Audit Log" actions={<>
        <ExportBar
          filename="audit-log-export"
          title={`${brand} — Audit Log`}
          rows={audit.map((a: any) => ({
            action: a.action || '',
            resource: a.resource || '',
            resourceId: a.resourceId || '',
            actor: a.actor?.name || a.actor?.email || 'system',
            createdAt: new Date(a.createdAt).toLocaleString(),
          }))}
          columns={[
            { header: 'Action', key: 'action' },
            { header: 'Resource', key: 'resource' },
            { header: 'Resource ID', key: 'resourceId' },
            { header: 'Actor', key: 'actor' },
            { header: 'When', key: 'createdAt' },
          ]}
        />
        <a href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
          View All in CMS ↗
        </a>
      </>}
      >
        <AuditTable rows={audit} />
      </DashboardSection>
    </>
  )
}

function AuditTable({ rows }: { rows: any[] }) {
  if (!rows.length) return <p className="dash-list-meta">No audit entries yet.</p>
  return (
    <div className="dash-table-wrap">
      <table className="table table-zebra">
        <thead>
          <tr>
            <th>Action</th>
            <th>Resource</th>
            <th>By</th>
            <th className="text-right">When</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>
                <span className="badge badge-primary badge-sm">{a.action}</span>
              </td>
              <td className="text-base-content">{a.resource}{a.resourceId ? ` #${a.resourceId}` : ''}</td>
              <td className="dash-list-meta">{a.actor?.name || a.actor?.email || 'system'}</td>
              <td className="dash-list-meta whitespace-nowrap text-right">
                {new Date(a.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SecurityFeed({ events }: { events: any[] }) {
  if (!events.length) return <p className="dash-list-meta">No recent security events.</p>
  return (
    <ul className="dash-list">
      {events.slice(0, 8).map((e) => (
        <li key={e.id}>
          <span className="dash-list-title">
            <span className="badge text-warning badge-sm">{e.action}</span>{' '}
            {e.resource}{e.resourceId ? ` #${e.resourceId}` : ''}
          </span>
          <span className="dash-list-meta">
            by {e.actor?.name || 'system'} · {new Date(e.createdAt).toLocaleDateString()}
          </span>
        </li>
      ))}
    </ul>
  )
}
