'use client'

import { useAdminT } from '@/lib/adminI18n'

/**
 * Static info banner shown at the top of the Users editor, immediately beneath
 * the RBAC plugin's injected fields (Super Admin flag, Roles, Manager). It
 * explains those loose top controls so admins don't mistake "Roles" for the
 * platform "Primary role" further down.
 *
 * The original copy emphasised "Roles" and "Manager" inline with <em>. Splitting
 * a sentence around emphasis tags forces translators to translate fragments out
 * of order, so the emphasis is dropped in favour of one coherent sentence pair.
 */
export const RbacFieldsNote = () => {
  const t = useAdminT()

  return (
    <div role="alert" className="alert alert-info text-sm">
      <span>
        <strong>{t('admin.rbacNote.title')}</strong>
        {' — '}
        {t('admin.rbacNote.body')}
      </span>
    </div>
  )
}
