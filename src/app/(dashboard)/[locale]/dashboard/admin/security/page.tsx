import { authenticateFirstFactor } from '@/lib/auth'
import { isMfaVerified } from '@/lib/mfaSession'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

import { PageHeader } from '@/components/PageHeader'
import { DashboardSection } from '@/components/DashboardSection'
import { ExportBar } from '@/components/ExportBar'
import { getSiteBrand } from '@/lib/siteSettings'

export const dynamic = 'force-dynamic'

// Actions that count as security-relevant for the "Recent Security Events"
// feed; everything else is still visible in the full audit log below.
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

export default async function AdminSecurityPage() {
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

  // COUNT(*) server-side: the old page derived this from the first page of 25
  // users, so it undercounted on any real dataset.
  const activeAdmins = await payload
    .count({
      collection: 'users',
      where: {
        and: [
          { role: { in: ['admin', 'super_admin'] } },
          { status: { equals: 'active' } },
        ],
      },
      overrideAccess: true,
    })
    .then((r) => r.totalDocs)
    .catch(() => 0)

  const roleLabel: Record<string, string> = {
    super_admin: t('admin.roleSuperAdmin'),
    admin: t('admin.roleAdmin'),
    agent: t('admin.roleAgent'),
    customer: t('admin.roleCustomer'),
  }

  const { companyName } = await getSiteBrand()
  const brand = companyName || 'RealEstate.om'

  return (
    <>
      <PageHeader
        title={t('admin.securityAuditCenter')}
        description={t('admin.securityAuditDesc')}
        actions={
          <a href={lpath('/dashboard/admin')} className="btn btn-ghost btn-sm">
            ← {t('admin.backToControlCenter')}
          </a>
        }
      />

      <DashboardSection
        title={t('admin.securityAuditCenter')}
        description={t('admin.securityAuditDesc')}
        actions={<span className="badge text-info">{t('admin.activeAdminsBadge', { count: activeAdmins })}</span>}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="dash-panel dash-kv">
            <p className="dash-kv-label">{t('admin.currentAccount')}</p>
            <p className="dash-kv-value dash-capitalize">{roleLabel[user.role] ?? user.role}</p>
            <p className="dash-kv-note">
              {t('admin.lastLogin')}:{' '}
              {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        <div className="dash-subsection">
          <div className="dash-section-head">
            <h3 className="dash-section-title">{t('admin.recentSecurityEvents')}</h3>
          </div>
          <SecurityFeed
            events={securityEvents}
            emptyLabel={t('admin.noSecurityEvents')}
            systemActor={t('admin.systemActor')}
            byActor={(name) => t('admin.byActor', { name })}
          />
        </div>
      </DashboardSection>

      <DashboardSection
        title={t('admin.recentActivityAuditLog')}
        actions={
          <>
            <ExportBar
              filename="audit-log-export"
              title={t('admin.auditExportTitle', { brand })}
              rows={audit.map((a: any) => ({
                action: a.action || '',
                resource: a.resource || '',
                resourceId: a.resourceId || '',
                actor: a.actor?.name || a.actor?.email || t('admin.systemActor'),
                createdAt: new Date(a.createdAt).toLocaleString(),
              }))}
              columns={[
                { header: t('admin.colAction'), key: 'action' },
                { header: t('admin.colResource'), key: 'resource' },
                { header: t('admin.colResourceId'), key: 'resourceId' },
                { header: t('admin.colBy'), key: 'actor' },
                { header: t('admin.colWhen'), key: 'createdAt' },
              ]}
            />
            <a href="/admin/collections/audit-logs" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              {t('admin.viewAllInCms')} ↗
            </a>
          </>
        }
      >
        <AuditTable
          rows={audit}
          labels={{
            action: t('admin.colAction'),
            resource: t('admin.colResource'),
            by: t('admin.colBy'),
            when: t('admin.colWhen'),
          }}
          emptyLabel={t('admin.noAuditEntries')}
          systemActor={t('admin.systemActor')}
        />
      </DashboardSection>
    </>
  )
}

function AuditTable({
  rows,
  labels,
  emptyLabel,
  systemActor,
}: {
  rows: any[]
  labels: { action: string; resource: string; by: string; when: string }
  emptyLabel: string
  systemActor: string
}) {
  if (!rows.length) return <p className="dash-list-meta">{emptyLabel}</p>
  return (
    <div className="dash-table-wrap">
      <table className="table table-zebra">
        <thead>
          <tr>
            <th>{labels.action}</th>
            <th>{labels.resource}</th>
            <th>{labels.by}</th>
            <th className="text-right">{labels.when}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>
                <span className="badge badge-primary badge-sm">{a.action}</span>
              </td>
              <td className="text-base-content">{a.resource}{a.resourceId ? ` #${a.resourceId}` : ''}</td>
              <td className="dash-list-meta">{a.actor?.name || a.actor?.email || systemActor}</td>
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

function SecurityFeed({
  events,
  emptyLabel,
  systemActor,
  byActor,
}: {
  events: any[]
  emptyLabel: string
  systemActor: string
  byActor: (name: string) => string
}) {
  if (!events.length) return <p className="dash-list-meta">{emptyLabel}</p>
  return (
    <ul className="dash-list">
      {events.slice(0, 8).map((e) => (
        <li key={e.id}>
          <span className="dash-list-title">
            <span className="badge text-warning badge-sm">{e.action}</span>{' '}
            {e.resource}{e.resourceId ? ` #${e.resourceId}` : ''}
          </span>
          <span className="dash-list-meta">
            {byActor(e.actor?.name || systemActor)} · {new Date(e.createdAt).toLocaleDateString()}
          </span>
        </li>
      ))}
    </ul>
  )
}
