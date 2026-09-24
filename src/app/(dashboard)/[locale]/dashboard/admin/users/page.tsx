import { authenticate, authenticateFirstFactor } from '@/lib/auth'
import { isMfaVerified } from '@/lib/mfaSession'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { DataTable } from '@/components/DataTable'
import { Pagination } from '@/components/Pagination'
import { UserStatusToggle } from '@/components/UserStatusToggle'
import { getSiteBrand } from '@/lib/siteSettings'
import { avatarInitials, avatarUrlFromMedia, type AvatarValue } from '@/lib/avatar'
import { type ColumnDef, toExportColumns, toExportRows } from '@/lib/dataTable'

export const dynamic = 'force-dynamic'

const USERS_PER_PAGE = 25

// Suspending an account is a privileged write, so it stays a server action
// colocated with the page that exposes the control (the same shape the sibling
// `reviews` page uses). The page-level role guard below is not an access
// boundary for this action — it re-authenticates on its own.
async function toggleUserStatus(id: number, next: 'active' | 'suspended') {
  'use server'
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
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

export default async function AdminUsersPage({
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

  // Role and status are stored as slugs; rendering them raw would show English
  // on `/ar`, so both resolve through the catalogue.
  const roleLabel: Record<string, string> = {
    super_admin: t('admin.roleSuperAdmin'),
    admin: t('admin.roleAdmin'),
    agent: t('admin.roleAgent'),
    customer: t('admin.roleCustomer'),
  }
  const statusLabel = (s: string) =>
    s === 'suspended' || s === 'disabled' || s === 'active' || s === 'pending'
      ? t(`status.${s}`)
      : s

  const columns: ColumnDef<any>[] = [
    {
      id: 'user',
      header: t('admin.colUser'),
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
      header: t('admin.colRole'),
      sortKey: 'role',
      cell: (u) => (
        <span className={`badge ${roleBadge[u.role] ?? 'badge-ghost'}`}>
          {roleLabel[u.role] ?? u.role}
        </span>
      ),
      exportValue: (u) => u.role || '',
    },
    {
      id: 'status',
      header: t('admin.colStatus'),
      sortKey: 'status',
      cell: (u) => (
        <span className={`badge ${statusBadge[u.status] ?? 'badge-ghost'}`}>
          {statusLabel(u.status)}
        </span>
      ),
      exportValue: (u) => u.status || '',
    },
    {
      id: 'lastLogin',
      header: t('admin.colLastLogin'),
      sortKey: 'lastLoginAt',
      cell: (u) => (
        <span className="dash-list-meta whitespace-nowrap">
          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}
        </span>
      ),
      exportValue: (u) => (u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'),
    },
    {
      header: t('admin.colAction'),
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
              {t('admin.edit')}
            </Link>
          )}
          <UserStatusToggle userId={Number(u.id)} currentStatus={u.status} onToggle={toggleUserStatus} />
        </div>
      ),
    },
  ]

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <>
      <PageHeader
        title={t('admin.userManagement')}
        description={t('admin.userManagementDesc')}
        actions={
          <a href={lpath('/dashboard/admin')} className="btn btn-ghost btn-sm">
            ← {t('admin.backToControlCenter')}
          </a>
        }
      />

      <DashboardSection
        title={t('admin.userManagement')}
        description={t('admin.usersTotal', { count: totalUsers })}
        actions={
          <>
            <ExportBar
              filename="users-export"
              title={t('admin.usersExportTitle', { brand })}
              rows={toExportRows(userList, columns)}
              columns={toExportColumns(columns)}
            />
            <a href="/admin/collections/users" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              {t('admin.openInCms')} ↗
            </a>
          </>
        }
      >
        {userList.length === 0 ? (
          <p className="dash-list-meta">{t('admin.noUsers')}</p>
        ) : (
          <DataTable
            docs={userList}
            columns={columns}
            locale={locale}
            rowKey={(u) => u.id}
            sort={{
              basePath: lpath('/dashboard/admin/users'),
              params: sp as Record<string, string>,
              current: sp.sort,
            }}
          />
        )}

        <div className="flex items-center justify-between mt-4">
          <span className="dash-list-meta">{t('admin.usersTotal', { count: totalUsers })}</span>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath={lpath('/dashboard/admin/users')}
            params={sp as Record<string, string>}
          />
        </div>
      </DashboardSection>
    </>
  )
}
