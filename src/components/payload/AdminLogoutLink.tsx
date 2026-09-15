'use client'

import { useAuth } from '@payloadcms/ui'

import { useAdminT } from '@/lib/adminI18n'

/**
 * Renders a "Logout" entry in the Payload CMS admin nav.
 * Only shown to admin / super_admin users.
 */
export const AdminLogoutLink = () => {
  const { user } = useAuth() ?? {}
  const t = useAdminT()
  const role = (user as { role?: string } | null | undefined)?.role

  if (role !== 'admin' && role !== 'super_admin') return null

  return (
    // Plain anchor on purpose: /admin/logout is a server route that clears the
    // auth cookie and redirects, so it must be a full navigation, not a Link.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/admin/logout" className="nav__link" style={{ marginTop: '0.5rem' }}>
      {t('admin.logout.label')}
    </a>
  )
}

export default AdminLogoutLink
