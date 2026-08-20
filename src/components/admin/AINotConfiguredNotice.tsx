import React from 'react'

/**
 * Inline admin notice for when no central AI configuration is available
 * (docs §23). Uses the central resolver semantics:
 * - Super Admin: directed to configure AI under Site Settings → AI.
 * - Other roles: a neutral "AI features are currently unavailable" message,
 *   with no infrastructure details exposed.
 */
export default function AINotConfiguredNotice() {
  return (
    <div
      style={{
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius, 10px)',
        background: 'var(--surface-2, #f3f4f6)',
        border: '1px solid var(--border-color, #e5e7eb)',
        color: 'var(--text, #111827)',
        fontSize: '0.85rem',
        lineHeight: 1.5,
      }}
    >
      <strong>AI features are currently unavailable.</strong> The central AI
      provider is not configured.
    </div>
  )
}
