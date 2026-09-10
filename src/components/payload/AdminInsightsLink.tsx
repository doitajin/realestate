'use client'

import { useConfig, useTranslation } from '@payloadcms/ui'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * Sidebar entry for the custom `/admin/insights` view.
 *
 * Payload only builds nav entries from collections / globals, so custom root
 * views have to be linked manually through `admin.components.afterNavLinks`.
 * Only shown to admin / super_admin users — same rule the view itself enforces.
 */
export const AdminInsightsLink = () => {
  const { config } = useConfig()
  const { i18n } = useTranslation()
  const pathname = usePathname()

  // The view itself gates on role, so a non-admin who somehow sees this link
  // gets the "administrators only" message instead of data.
  const href = `${config.routes.admin}/insights`
  const isArabic = i18n?.language === 'ar'
  const label = isArabic ? 'الرؤى التحليلية' : 'Insights'
  const isActive = Boolean(pathname?.startsWith(href))

  return (
    <Link
      href={href}
      prefetch={false}
      className={`nav__link${isActive ? ' nav__link-active' : ''}`}
      style={{ marginTop: '0.5rem' }}
    >
      {label}
    </Link>
  )
}

export default AdminInsightsLink
