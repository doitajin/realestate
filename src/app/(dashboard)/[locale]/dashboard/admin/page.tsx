import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'
import { UserStatusToggle } from '@/components/UserStatusToggle'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { getEffectivePermissions } from '@/lib/effectivePermissions'
import { getSiteBrand } from '@/lib/siteSettings'
import { avatarInitials, avatarUrlFromMedia, type AvatarValue } from '@/lib/avatar'

export const dynamic = 'force-dynamic'

const USERS_PER_PAGE = 25

type Status = 'pending' | 'active' | 'suspended' | 'disabled'

async function toggleUserStatus(id: number, next: 'active' | 'suspended') {
  'use server'
  const payload = await getPayload({ config: await config })
  const token = (await cookies()).get('payload-token')?.value
  const authHeaders = new Headers()
  if (token) authHeaders.set('Cookie', `payload-token=${token}`)
  const { user } = await authenticate(payload, authHeaders as any)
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
  searchParams: Promise<{ page?: string }>
}) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  const mfaCookie = (await headers()).get('cookie')?.match(/mfa_verified=([^;]+)/)?.[1]
  if (user.mfaEnabled && mfaCookie !== String(user.id)) {
    redirect(lpath('/dashboard/mfa'))
  }

  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const userRes = await payload.find({
    collection: 'users',
    limit: USERS_PER_PAGE,
    page,
    sort: '-createdAt',
    depth: 1,
    overrideAccess: true,
    // users.name / phone are localized — without an explicit locale Payload
    // falls back to 'en', so Arabic admins would see English names.
    locale: locale as any,
  })
  const userList = userRes.docs
  const totalUsers = userRes.totalDocs
  const totalPages = userRes.totalPages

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

  const perms = await getEffectivePermissions(payload, user)
  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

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
        <StatCard label="Your grants" value={perms.permissions.length} />
      </StatGrid>

      {/* Quick Action Matrix */}
      <DashboardSection title="Admin Management Tools">
        <div className="dash-panel">
          <div className="dash-actions">
            {[
              { href: '/admin/collections/roles', label: 'Roles Matrix', icon: '👥', external: true },
              { href: '/admin/collections/permissions', label: 'Permissions', icon: '🛡️', external: true },
              { href: lpath('/dashboard/admin/reports'), label: 'Reports & Analytics', icon: '📊' },
              { href: '/admin/globals/site-settings', label: 'Site Settings', icon: '⚙️', external: true },
              { href: '/admin/collections/feature-flags', label: 'Feature Flags', icon: '🚩', external: true },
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

      {/* User Management */}
      <DashboardSection
        title="User Management"
        description={`${totalUsers} registered users across all roles`}
        actions={<>
          <ExportBar
            filename="users-export"
            title={`${brand} — User Accounts`}
            rows={userList.map((u: any) => ({
              id: u.id,
              name: u.name || '',
              email: u.email || '',
              role: u.role || '',
              status: u.status || '',
              lastLogin: u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—',
            }))}
            columns={[
              { header: 'ID', key: 'id' },
              { header: 'Name', key: 'name' },
              { header: 'Email', key: 'email' },
              { header: 'Role', key: 'role' },
              { header: 'Status', key: 'status' },
              { header: 'Last Login', key: 'lastLogin' },
            ]}
          />
          <a href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            Open in CMS ↗
          </a>
        </>}
      >
        <div className="dash-table-wrap">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Permissions</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {userList.map((u: any) => (
                <UserRow
                  key={u.id}
                  u={u}
                  canEdit={user.role === 'super_admin' || user.role === 'admin'}
                  onToggle={toggleUserStatus}
                  perms={getEffectivePermissions(payload, u)}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="dash-pager">
            <span>
              Page {page} of {totalPages} ({totalUsers} total users)
            </span>
            <div className="join">
              <Link
                href={`/dashboard/admin?page=${page - 1}`}
                className={`btn btn-sm btn-ghost join-item ${page <= 1 ? 'btn-disabled' : ''}`}
              >
                « Prev
              </Link>
              <Link
                href={`/dashboard/admin?page=${page + 1}`}
                className={`btn btn-sm btn-ghost join-item ${page >= totalPages ? 'btn-disabled' : ''}`}
              >
                Next »
              </Link>
            </div>
          </div>
        )}
      </DashboardSection>

      {/* Security Center */}
      <DashboardSection
        title="Security & Audit Center"
        description="Account verification, active grants, and event monitoring"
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
          <div className="dash-panel dash-kv">
            <p className="dash-kv-label">Effective RBAC Scope</p>
            <p className="dash-kv-value">{perms.permissions.length} active grants</p>
            <p className="dash-kv-note">Roles: [{perms.roleSlugs.join(', ') || 'none'}]</p>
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

async function UserRow({
  u,
  canEdit,
  onToggle,
  perms,
}: {
  u: any
  canEdit: boolean
  onToggle: (id: number, next: 'active' | 'suspended') => Promise<void>
  perms: Promise<{ roleSlugs: string[]; permissions: string[] }>
}) {
  const p = await perms
  const avatarUrl = avatarUrlFromMedia(u.avatar as AvatarValue)
  return (
    <tr>
      <td>
        <div className="dash-user">
          <div className="dash-user-avatar">
            {avatarUrl ? <img src={avatarUrl} alt={u.name} /> : avatarInitials(u.name)}
          </div>
          <div>
            <div className="font-bold text-base-content">{u.name || '—'}</div>
            <div className="dash-list-meta">{u.email}</div>
          </div>
        </div>
      </td>
      <td>
        <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>
      </td>
      <td>
        <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>
      </td>
      <td className="dash-list-meta whitespace-nowrap">
        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
      </td>
      <td>
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            {p.permissions.length} permissions ▾
          </summary>
          <div className="mt-2">
            <span className="dash-list-meta text-xs">Roles: {p.roleSlugs.join(', ') || '—'}</span>
            <div className="dash-perm-list">
              {p.permissions.map((perm) => (
                <span key={perm} className="badge badge-ghost badge-sm dash-mono">
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </details>
      </td>
      <td className="text-right">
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
          <UserStatusToggle userId={Number(u.id)} currentStatus={u.status} onToggle={onToggle} />
        </div>
      </td>
    </tr>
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
