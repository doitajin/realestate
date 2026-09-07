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
import { ExportBar } from '@/components/ExportBar'
import { getEffectivePermissions } from '@/lib/effectivePermissions'
import { getSiteBrand } from '@/lib/siteSettings'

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
  active: 'badge-success',
  pending: 'badge-info',
  suspended: 'badge-warning',
  disabled: 'badge-error',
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
    <div className="space-y-8">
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
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Admin Management Tools</h2>
        </div>
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body flex flex-row flex-wrap gap-2">
            <Link href="/admin/collections/roles" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              👥 Roles Matrix
            </Link>
            <Link href="/admin/collections/permissions" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              🛡️ Permissions
            </Link>
            <Link href={lpath("/dashboard/admin/reports")} className="btn btn-primary btn-sm">
              📊 Reports & Analytics
            </Link>
            <Link href="/admin/globals/site-settings" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              ⚙️ Site Settings
            </Link>
            <Link href="/admin/collections/feature-flags" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              🚩 Feature Flags
            </Link>
            <Link href={lpath("/dashboard/admin/notification-templates")} className="btn btn-primary btn-sm">
              🔔 Notification Templates
            </Link>
            <Link href={lpath("/dashboard/mfa")} className="btn btn-ghost btn-sm">
              🔐 MFA Settings
            </Link>
            <Link href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              📋 Audit Logs
            </Link>
          </div>
        </div>
      </section>

      {/* User Management */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-semibold text-base-content">User Management</h2>
            <p className="mt-1 text-sm text-base-content/70">
              {totalUsers} registered users across all roles
            </p>
          </div>
          <div className="flex items-center gap-2">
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
          </div>
        </div>

        <div className="overflow-x-auto rounded-box border border-base-300">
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
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-base-300 pt-4">
            <span className="text-sm text-base-content/70">
              Page {page} of {totalPages} ({totalUsers} total users)
            </span>
            <div className="flex gap-2">
              <Link
                href={`/dashboard/admin?page=${page - 1}`}
                className={`btn btn-ghost btn-sm ${page <= 1 ? 'btn-disabled' : ''}`}
              >
                ← Prev
              </Link>
              <Link
                href={`/dashboard/admin?page=${page + 1}`}
                className={`btn btn-ghost btn-sm ${page >= totalPages ? 'btn-disabled' : ''}`}
              >
                Next →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Security Center */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-semibold text-base-content">Security & Audit Center</h2>
            <p className="mt-1 text-sm text-base-content/70">
              Account verification, active grants, and event monitoring
            </p>
          </div>
          <span className="badge badge-info">{activeAdmins} active admins</span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="card bg-base-100 shadow-sm">
            <div className="card-body">
              <p className="text-sm text-base-content/70">Current Account</p>
              <p className="font-bold text-base-content">{user.role.replace('_', ' ')}</p>
              <p className="text-sm text-base-content/70">
                Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}
              </p>
            </div>
          </div>
          <div className="card bg-base-100 shadow-sm">
            <div className="card-body">
              <p className="text-sm text-base-content/70">Effective RBAC Scope</p>
              <p className="font-bold text-base-content">{perms.permissions.length} active grants</p>
              <p className="text-sm text-base-content/70">
                Roles: [{perms.roleSlugs.join(', ') || 'none'}]
              </p>
            </div>
          </div>
        </div>

        <h3 className="mb-3 mt-6 text-base font-display font-semibold text-base-content">Recent Security Events</h3>
        <SecurityFeed events={securityEvents} />
      </section>

      {/* Audit Log */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-display font-semibold text-base-content">Recent Activity Audit Log</h2>
          <div className="flex items-center gap-2">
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
          </div>
        </div>
        <AuditTable rows={audit} />
      </section>
    </div>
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
  const avatarUrl = (() => {
    if (typeof u.avatar === 'object' && u.avatar !== null) {
      return (u.avatar as any).url ?? ((u.avatar as any).filename ? `/media/${(u.avatar as any).filename}` : null)
    }
    return null
  })()
  console.log('[Avatar Debug] Admin UserRow avatarUrl:', avatarUrl, 'u.avatar:', u.avatar, 'u.name:', u.name)
  return (
    <tr className="border-b border-base-300">
      <td>
        <div className="flex items-center gap-3">
          <div className="avatar">
            <div className="w-10 rounded-full">
              {avatarUrl ? (
                <img src={avatarUrl} alt={u.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-sm">
                  {(u.name || 'U').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>
          <div>
            <div className="font-bold text-base-content">{u.name || '—'}</div>
            <div className="text-sm text-base-content/70">{u.email}</div>
          </div>
        </div>
      </td>
      <td>
        <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>
      </td>
      <td>
        <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>
      </td>
      <td className="whitespace-nowrap text-sm text-base-content/70">
        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
      </td>
      <td>
        <details className="group">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            {p.permissions.length} permissions ▾
          </summary>
          <div className="mt-2 flex max-w-[340px] flex-col gap-1.5">
            <span className="text-xs text-base-content/70">Roles: {p.roleSlugs.join(', ') || '—'}</span>
            <div className="flex flex-wrap gap-1">
              {p.permissions.map((perm) => (
                <span key={perm} className="badge badge-ghost badge-sm font-mono">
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
  if (!rows.length) return <p className="text-base-content/70">No audit entries yet.</p>
  return (
    <div className="overflow-x-auto rounded-box border border-base-300">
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
            <tr key={a.id} className="border-b border-base-300">
              <td>
                <span className="badge badge-primary badge-sm">{a.action}</span>
              </td>
              <td className="text-base-content">{a.resource}{a.resourceId ? ` #${a.resourceId}` : ''}</td>
              <td className="text-base-content/70">{a.actor?.name || a.actor?.email || 'system'}</td>
              <td className="whitespace-nowrap text-right text-sm text-base-content/70">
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
  if (!events.length) return <p className="text-base-content/70">No recent security events.</p>
  return (
    <ul className="list bg-base-100 rounded-box shadow-sm">
      {events.slice(0, 8).map((e) => (
        <li key={e.id} className="list-row">
          <div className="flex items-center gap-3">
            <span className="badge badge-warning badge-sm">{e.action}</span>
            <span className="font-semibold text-base-content">
              {e.resource}{e.resourceId ? ` #${e.resourceId}` : ''}
            </span>
          </div>
          <span className="text-sm text-base-content/70">
            by {e.actor?.name || 'system'} · {new Date(e.createdAt).toLocaleDateString()}
          </span>
        </li>
      ))}
    </ul>
  )
}
