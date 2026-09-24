import { authenticateFirstFactor } from '@/lib/auth'
import { isMfaVerified } from '@/lib/mfaSession'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import Link from 'next/link'

import { PageHeader } from '@/components/PageHeader'
import { StatCard, StatGrid } from '@/components/StatCard'
import { DashboardSection } from '@/components/DashboardSection'

export const dynamic = 'force-dynamic'

/**
 * Admin Overview hub.
 *
 * This page used to carry the entire admin surface — the user table, the
 * security feed and the audit log all lived here. Each of those now has its own
 * page (`/dashboard/admin/users`, `/dashboard/admin/security`), so this is a
 * landing page: headline numbers, a link to every sub-area, and a short
 * recent-activity preview.
 */
export default async function SuperAdminDashboard() {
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

  // COUNT(*) server-side. The previous implementation derived "active admins"
  // from the first page of 25 users and showed `audit.length` (capped at 30) as
  // if it were the total — both undercounted on any real dataset.
  const [totalUsers, activeAdmins, auditEntries, recentAudit] = await Promise.all([
    payload.count({ collection: 'users', overrideAccess: true }).then((r) => r.totalDocs).catch(() => 0),
    payload
      .count({
        collection: 'users',
        where: {
          and: [{ role: { in: ['admin', 'super_admin'] } }, { status: { equals: 'active' } }],
        },
        overrideAccess: true,
      })
      .then((r) => r.totalDocs)
      .catch(() => 0),
    payload
      .count({ collection: 'audit-logs' as any, overrideAccess: true })
      .then((r) => r.totalDocs)
      .catch(() => 0),
    payload
      .find({
        collection: 'audit-logs' as any,
        limit: 5,
        sort: '-createdAt',
        depth: 1,
        overrideAccess: true,
        // `audit-logs` is not localized, but the joined `actor` is a user and
        // users.name is localized.
        locale: locale as any,
      })
      .then((r) => r.docs)
      .catch(() => [] as any[]),
  ])

  const roleLabel: Record<string, string> = {
    super_admin: t('admin.roleSuperAdmin'),
    admin: t('admin.roleAdmin'),
    agent: t('admin.roleAgent'),
    customer: t('admin.roleCustomer'),
  }

  const actions: { href: string; label: string; icon: string; external?: boolean }[] = [
    { href: lpath('/dashboard/admin/reports'), label: t('admin.reportsAnalytics'), icon: '📊' },
    { href: lpath('/dashboard/admin/users'), label: t('admin.userManagement'), icon: '👥' },
    { href: lpath('/dashboard/admin/security'), label: t('admin.securityAuditCenter'), icon: '🛡️' },
    { href: lpath('/dashboard/admin/notifications'), label: t('admin.notificationsTitle'), icon: '🔔' },
    {
      href: lpath('/dashboard/admin/notification-templates'),
      label: t('admin.notificationTemplates'),
      icon: '📝',
    },
    { href: lpath('/dashboard/admin/reviews'), label: t('admin.reviews'), icon: '⭐' },
    { href: lpath('/dashboard/mfa'), label: t('admin.mfa'), icon: '🔐' },
    { href: '/admin/globals/site-settings', label: t('admin.siteSettings'), icon: '⚙️', external: true },
    { href: '/admin/collections/audit-logs', label: t('admin.auditLogs'), icon: '📋', external: true },
  ]

  return (
    <>
      <PageHeader
        title={t('admin.controlCenterTitle')}
        description={t('admin.controlCenterDesc', { role: roleLabel[user.role] ?? user.role })}
      />

      <StatGrid>
        <StatCard label={t('admin.totalUsers')} value={totalUsers} accent="primary" />
        <StatCard label={t('admin.activeAdmins')} value={activeAdmins} accent="info" />
        <StatCard label={t('admin.auditEntries')} value={auditEntries} />
      </StatGrid>

      {/* Quick Action Matrix — every admin sub-area, grouped by destination. */}
      <DashboardSection title={t('admin.adminTools')}>
        <div className="dash-panel">
          <div className="dash-actions">
            {actions.map((a) => (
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

      {/* Recent activity preview — the full log lives on the Security page. */}
      <DashboardSection
        title={t('admin.recentActivity')}
        actions={
          <Link href={lpath('/dashboard/admin/security')} className="btn btn-ghost btn-sm">
            {t('common.viewAll')}
          </Link>
        }
      >
        {recentAudit.length === 0 ? (
          <p className="dash-list-meta">{t('admin.noAuditEntries')}</p>
        ) : (
          <ul className="dash-list">
            {recentAudit.map((a: any) => (
              <li key={a.id}>
                <span className="dash-list-title">
                  <span className="badge badge-primary badge-sm">{a.action}</span>{' '}
                  {a.resource}
                  {a.resourceId ? ` #${a.resourceId}` : ''}
                </span>
                <span className="dash-list-meta">
                  {t('admin.byActor', { name: a.actor?.name || a.actor?.email || t('admin.systemActor') })} ·{' '}
                  {new Date(a.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
    </>
  )
}
