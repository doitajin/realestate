import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { UserStatusToggle } from '@/components/UserStatusToggle'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { getEffectivePermissions } from '@/lib/effectivePermissions'

export const dynamic = 'force-dynamic'

const USERS_PER_PAGE = 25

type Status = 'pending' | 'active' | 'suspended' | 'disabled'

async function toggleUserStatus(id: number, next: 'active' | 'suspended') {
  'use server'
  const payload = await getPayload({ config: await config })
  // In a Server Action, `headers()` does not reliably carry the auth cookie the
  // way a page render does. Read the token explicitly and pass it to Payload
  // via the same `payload-token` cookie header that a page render uses.
  const token = (await cookies()).get('payload-token')?.value
  const authHeaders = new Headers()
  if (token) authHeaders.set('Cookie', `payload-token=${token}`)
  const { user } = await authenticate(payload, authHeaders as any)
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
  if (!user) redirect('/login')
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect('/dashboard')

  // MFA enforcement (spec §44, §68): if MFA is enabled, require a verified
  // session cookie before granting access to the control center.
  const mfaCookie = (await headers()).get('cookie')?.match(/mfa_verified=([^;]+)/)?.[1]
  if (user.mfaEnabled && mfaCookie !== String(user.id)) {
    redirect('/dashboard/mfa')
  }

  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const userRes = await payload.find({
    collection: 'users',
    limit: USERS_PER_PAGE,
    page,
    sort: '-createdAt',
    depth: 0,
    overrideAccess: true,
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
    })
    .then((r) => r.docs)
    .catch(() => [] as any[])

  const securityEvents = audit.filter((a) => SECURITY_ACTIONS.includes(a.action))
  const activeAdmins = userList.filter(
    (u: any) => (u.role === 'admin' || u.role === 'super_admin') && u.status === 'active',
  ).length

  const perms = await getEffectivePermissions(payload, user)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Super Admin — Control Center"
        description={`Signed in as ${user.role.replace('_', ' ')}`}
      />
      <StatGrid>
        <StatCard label="Total users" value={totalUsers} />
        <StatCard label="Active admins" value={activeAdmins} />
        <StatCard label="Audit entries" value={audit.length} />
        <StatCard label="Your grants" value={perms.permissions.length} />
      </StatGrid>

      {/* User Management */}
      <section className="card bg-base-100 shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Users</h2>
          <div className="flex gap-2">
            <Link href="/dashboard/mfa" className="btn btn-sm btn-outline">
              MFA Settings
            </Link>
            <a href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
              Open in CMS
            </a>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Effective Permissions</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {userList.map((u: any) => (
                <UserRow
                  key={u.id}
                  u={u}
                  onToggle={toggleUserStatus}
                  perms={getEffectivePermissions(payload, u)}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 text-sm">
            <span className="opacity-60">
              Page {page} of {totalPages} · {totalUsers} users
            </span>
            <div className="flex gap-2">
              <Link
                href={`/dashboard/admin?page=${page - 1}`}
                className="btn btn-sm btn-outline"
                aria-disabled={page <= 1}
                style={page <= 1 ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
              >
                ← Prev
              </Link>
              <Link
                href={`/dashboard/admin?page=${page + 1}`}
                className="btn btn-sm btn-outline"
                aria-disabled={page >= totalPages}
                style={page >= totalPages ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
              >
                Next →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Roles & Permissions */}
      <section className="card bg-base-100 shadow p-4">
        <h2 className="text-lg font-semibold mb-2">Roles &amp; Permissions</h2>
        <p className="muted text-sm mb-3">
          The permission matrix is managed in Payload Admin (provided by the RBAC plugin).
        </p>
        <div className="flex gap-2">
          <Link href="/admin/collections/roles" target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
            Roles
          </Link>
          <Link href="/admin/collections/permissions" target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
            Permissions
          </Link>
          <Link href="/dashboard/admin/reports" className="btn btn-sm btn-accent">
            Reports
          </Link>
          <Link href="/admin/globals/site-settings" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            Site Settings
          </Link>
          <Link href="/admin/collections/feature-flags" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            Feature Flags
          </Link>
          <Link href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            Audit Logs (CMS)
          </Link>
        </div>
      </section>

      {/* Security Center */}
      <section className="card bg-base-100 shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Security Center</h2>
          <span className="badge badge-info">{activeAdmins} active admins</span>
        </div>
        <p className="text-sm mb-2">
          <span className="font-medium">Your account:</span> {user.role.replace('_', ' ')} ·
          last login {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}
        </p>
        <p className="text-sm mb-3">
          Your effective permissions: <span className="badge badge-ghost">{perms.permissions.length}</span> grants
          across roles [{perms.roleSlugs.join(', ') || '—'}]
        </p>
        <h3 className="font-medium text-sm mb-2">Recent security events</h3>
        <SecurityFeed events={securityEvents} />
      </section>

      {/* Audit Log */}
      <section className="card bg-base-100 shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Audit Log</h2>
          <a href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            View all
          </a>
        </div>
        <AuditTable rows={audit} />
      </section>
    </div>
  )
}

async function UserRow({
  u,
  onToggle,
  perms,
}: {
  u: any
  onToggle: (id: number, next: 'active' | 'suspended') => Promise<void>
  perms: Promise<{ roleSlugs: string[]; permissions: string[] }>
}) {
  const p = await perms
  return (
    <tr>
      <td>{u.name || '—'}</td>
      <td>{u.email}</td>
      <td>
        <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>
      </td>
      <td>
        <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>
      </td>
      <td className="whitespace-nowrap text-sm">
        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}
      </td>
      <td>
        <details>
          <summary className="cursor-pointer text-sm text-primary">
            {p.permissions.length} permissions
          </summary>
          <div className="mt-2 flex flex-col gap-1">
            <span className="text-xs opacity-60">Roles: {p.roleSlugs.join(', ') || '—'}</span>
            <div className="flex flex-wrap gap-1 max-w-md">
              {p.permissions.map((perm) => (
                <span key={perm} className="badge badge-sm badge-ghost font-mono text-[10px]">
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </details>
      </td>
      <td>
        <UserStatusToggle userId={Number(u.id)} currentStatus={u.status} onToggle={onToggle} />
      </td>
    </tr>
  )
}

function AuditTable({ rows }: { rows: any[] }) {
  if (!rows.length) return <p className="text-sm opacity-60">No audit entries yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="table table-sm">
        <thead>
          <tr>
            <th>Action</th>
            <th>Resource</th>
            <th>By</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>
                <span className="badge badge-sm badge-outline">{a.action}</span>
              </td>
              <td>
                {a.resource}
                {a.resourceId ? ` #${a.resourceId}` : ''}
              </td>
              <td>{a.actor?.name || a.actor?.email || 'system'}</td>
              <td>{new Date(a.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SecurityFeed({ events }: { events: any[] }) {
  if (!events.length) return <p className="text-sm opacity-60">No recent security events.</p>
  return (
    <ul className="menu bg-base-200 rounded-box text-sm">
      {events.slice(0, 10).map((e) => (
        <li key={e.id}>
          <span>
            <span className="badge badge-sm badge-warning">{e.action}</span>
            {e.resource}
            {e.resourceId ? ` #${e.resourceId}` : ''} — by {e.actor?.name || 'system'} ·{' '}
            {new Date(e.createdAt).toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
  )
}
