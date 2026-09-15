'use client'

import { useAdminT } from '@/lib/adminI18n'

/**
 * Inline admin notice for when no central AI configuration is available
 * (docs §23). Uses the central resolver semantics:
 * - Super Admin: directed to configure AI under Site Settings → AI.
 * - Other roles: a neutral "AI features are currently unavailable" message,
 *   with no infrastructure details exposed.
 *
 * NOTE: nothing currently registers this component — it is not referenced in
 * `payload.config.ts`, in any collection/global field config, or in the admin
 * importMap, so it does not render anywhere today. Kept localised so it is
 * ready to wire up.
 */
export default function AINotConfiguredNotice() {
  const t = useAdminT()

  return (
    <div role="alert" className="alert alert-warning text-sm">
      <span>
        <strong>{t('admin.aiNotice.title')}</strong> {t('admin.aiNotice.body')}
      </span>
    </div>
  )
}
