import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { UserStatusToggle } from '@/components/UserStatusToggle'

export const dynamic = 'force-dynamic'

type Status = 'pending' | 'active' | 'suspended' | 'disabled'

async function toggleUserStatus(id: number, next: Status) {
  'use server'
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || (user.role !== 'super_admin' && user.role !== 'admin')) {
    throw new Error('Not authorized.')
  }
  // Prevent locking out the last super admin.
  if (next !== 'active') {
    const sa = await payload.find({
      collection: 'users',
      where: { role: { equals: 'super_admin' }, status: { equals: 'active' } },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })
    const target = await payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true }).catch(() => null)
    if (target?.role === 'super_admin' && (sa.totalDocs <= 1)) {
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

export default async function SuperAdminDashboard() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) redirect('/login')
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect('/dashboard')

  const [props, users, agents, customers, enquiries] = await Promise.all([
    payload.count({ collection: 'properties', overrideAccess: true }),
    payload.count({ collection: 'users', overrideAccess: true }),
    payload.count({ collection: 'agents', overrideAccess: true }),
    payload.count({ collection: 'users', where: { role: { equals: 'customer' } }, overrideAccess: true }),
    payload.count({ collection: 'enquiries', overrideAccess: true }),
  ])

  const userList = await payload
    .find({ collection: 'users', limit: 50, sort: '-createdAt', depth: 0, overrideAccess: true })
    .then((r) => r.docs)

  const kpis = [
    { label: 'Properties', value: props.totalDocs },
    { label: 'Users', value: users.totalDocs },
    { label: 'Agents', value: agents.totalDocs },
    { label: 'Customers', value: customers.totalDocs },
    { label: 'Enquiries', value: enquiries.totalDocs },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Super Admin</h1>
        <span className="badge badge-secondary">{user.role.replace('_', ' ')}</span>
      </div>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="card bg-base-100 shadow p-4">
            <div className="text-3xl font-bold">{k.value}</div>
            <div className="muted text-sm">{k.label}</div>
          </div>
        ))}
      </section>

      <section className="card bg-base-100 shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Users</h2>
          <a href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            Open in CMS
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {userList.map((u: any) => (
                <tr key={u.id}>
                  <td>{u.name || '—'}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>{u.role}</span>
                  </td>
                  <td>
                    <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>{u.status}</span>
                  </td>
                  <td>
                    <UserStatusToggle
                      userId={Number(u.id)}
                      currentStatus={u.status}
                      onToggle={toggleUserStatus}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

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
          <Link href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline">
            Users
          </Link>
        </div>
      </section>
    </div>
  )
}
