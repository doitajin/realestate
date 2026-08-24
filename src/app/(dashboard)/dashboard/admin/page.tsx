import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { UserStatusToggle } from '@/components/UserStatusToggle'
import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { ExportBar } from '@/components/ExportBar'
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
    <div className="dashboard">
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
      <section className="dashboard-section">
        <div className="section-head">
          <h2>Admin Management Tools</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          <Link href="/admin/collections/roles" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            👥 Roles Matrix
          </Link>
          <Link href="/admin/collections/permissions" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            🛡️ Permissions
          </Link>
          <Link href="/dashboard/admin/reports" className="btn btn-primary btn-sm">
            📊 Reports & Analytics
          </Link>
          <Link href="/admin/globals/site-settings" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            ⚙️ Site Settings
          </Link>
          <Link href="/admin/collections/feature-flags" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            🚩 Feature Flags
          </Link>
          <Link href="/dashboard/admin/notification-templates" className="btn btn-primary btn-sm">
            🔔 Notification Templates
          </Link>
          <Link href="/dashboard/mfa" className="btn btn-ghost btn-sm">
            🔐 MFA Settings
          </Link>
          <Link href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            📋 Audit Logs
          </Link>
        </div>
      </section>

      {/* User Management */}
      <section className="dashboard-section">
        <div className="section-head">
          <div>
            <h2>User Management</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
              {totalUsers} registered users across all roles
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <ExportBar
              filename="users-export"
              title="RealEstate.om — User Accounts"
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

        <div className="table-responsive" style={{ overflowX: 'auto', width: '100%' }}>
          <table className="dashboard-data-table" style={{ width: '100%', minWidth: '780px', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>User</th>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Role</th>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Status</th>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Last login</th>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Permissions</th>
                <th style={{ textAlign: 'right', padding: '0.75rem 1rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Action</th>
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
              Page {page} of {totalPages} ({totalUsers} total users)
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link
                href={`/dashboard/admin?page=${page - 1}`}
                className="btn btn-ghost btn-sm"
                aria-disabled={page <= 1}
                style={page <= 1 ? { pointerEvents: 'none', opacity: 0.4 } : undefined}
              >
                ← Prev
              </Link>
              <Link
                href={`/dashboard/admin?page=${page + 1}`}
                className="btn btn-ghost btn-sm"
                aria-disabled={page >= totalPages}
                style={page >= totalPages ? { pointerEvents: 'none', opacity: 0.4 } : undefined}
              >
                Next →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Security Center */}
      <section className="dashboard-section">
        <div className="section-head">
          <div>
            <h2>Security & Audit Center</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
              Account verification, active grants, and event monitoring
            </p>
          </div>
          <span className="badge badge-info">{activeAdmins} active admins</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ background: 'var(--surface-2)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>Current Account</p>
            <p style={{ margin: '0.25rem 0 0', fontWeight: 700, color: '#0f172a' }}>{user.role.replace('_', ' ')}</p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}
            </p>
          </div>
          <div style={{ background: 'var(--surface-2)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>Effective RBAC Scope</p>
            <p style={{ margin: '0.25rem 0 0', fontWeight: 700, color: '#0f172a' }}>{perms.permissions.length} active grants</p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Roles: [{perms.roleSlugs.join(', ') || 'none'}]
            </p>
          </div>
        </div>

        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.75rem' }}>Recent Security Events</h3>
        <SecurityFeed events={securityEvents} />
      </section>

      {/* Audit Log */}
      <section className="dashboard-section">
        <div className="section-head">
          <h2>Recent Activity Audit Log</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <ExportBar
              filename="audit-log-export"
              title="RealEstate.om — Audit Log"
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
  return (
    <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
      <td style={{ padding: '0.85rem 1rem' }}>
        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>{u.name || '—'}</div>
        <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{u.email}</div>
      </td>
      <td style={{ padding: '0.85rem 1rem' }}>
        <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>
      </td>
      <td style={{ padding: '0.85rem 1rem' }}>
        <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>
      </td>
      <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap', fontSize: '0.84rem', color: '#475569' }}>
        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
      </td>
      <td style={{ padding: '0.85rem 1rem' }}>
        <details>
          <summary style={{ cursor: 'pointer', fontSize: '0.84rem', color: 'var(--primary)', fontWeight: 600 }}>
            {p.permissions.length} permissions ▾
          </summary>
          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '340px' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Roles: {p.roleSlugs.join(', ') || '—'}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
              {p.permissions.map((perm) => (
                <span key={perm} style={{ display: 'inline-block', padding: '0.15rem 0.35rem', background: 'var(--surface-2)', borderRadius: '3px', fontSize: '0.72rem', fontFamily: 'var(--font-mono, monospace)', color: '#334155' }}>
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </details>
      </td>
      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center' }}>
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
  if (!rows.length) return <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No audit entries yet.</p>
  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'separate', borderSpacing: 0 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '0.65rem 0.85rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Action</th>
            <th style={{ textAlign: 'left', padding: '0.65rem 0.85rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>Resource</th>
            <th style={{ textAlign: 'left', padding: '0.65rem 0.85rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>By</th>
            <th style={{ textAlign: 'right', padding: '0.65rem 0.85rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', background: 'var(--surface-2)', borderBottom: '1px solid var(--border-color)' }}>When</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
              <td style={{ padding: '0.7rem 0.85rem' }}>
                <span className="badge badge-primary">{a.action}</span>
              </td>
              <td style={{ padding: '0.7rem 0.85rem', fontSize: '0.88rem', color: '#0f172a' }}>
                {a.resource}
                {a.resourceId ? ` #${a.resourceId}` : ''}
              </td>
              <td style={{ padding: '0.7rem 0.85rem', fontSize: '0.88rem', color: '#64748b' }}>
                {a.actor?.name || a.actor?.email || 'system'}
              </td>
              <td style={{ padding: '0.7rem 0.85rem', fontSize: '0.84rem', color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap' }}>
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
  if (!events.length) return <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No recent security events.</p>
  return (
    <ul className="simple-list">
      {events.slice(0, 8).map((e) => (
        <li key={e.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span className="badge badge-warning">{e.action}</span>
            <span style={{ fontSize: '0.88rem', color: '#0f172a', fontWeight: 600 }}>
              {e.resource}{e.resourceId ? ` #${e.resourceId}` : ''}
            </span>
          </div>
          <span style={{ fontSize: '0.82rem', color: '#64748b', whiteSpace: 'nowrap' }}>
            by {e.actor?.name || 'system'} · {new Date(e.createdAt).toLocaleDateString()}
          </span>
        </li>
      ))}
    </ul>
  )
}

