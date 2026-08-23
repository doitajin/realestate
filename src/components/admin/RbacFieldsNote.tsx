'use client'

/**
 * Static info banner shown at the top of the Users editor, immediately beneath
 * the RBAC plugin's injected fields (Super Admin flag, Roles, Manager). It
 * explains those loose top controls so admins don't mistake "Roles" for the
 * platform "Primary role" further down.
 */
export const RbacFieldsNote = () => {
  return (
    <div
      style={{
        marginBottom: '1rem',
        padding: '0.7rem 1rem',
        borderRadius: '8px',
        background: 'var(--surface-2, #f1f5f9)',
        border: '1px solid var(--border-color, #e2e8f0)',
        fontSize: '0.82rem',
        lineHeight: 1.45,
        color: '#475569',
      }}
    >
      <strong style={{ color: '#0f172a' }}>RBAC controls</strong> — the Super Admin flag, the{' '}
      <em>Roles</em> (permission groups) field, and <em>Manager</em> are managed by the
      Roles &amp; Permissions system and are hidden from this form. User access here is
      driven entirely by the platform <em>Primary role</em> below (Customer / Agent / Admin /
      Super Admin), which routes each user to their own dashboard.
    </div>
  )
}
