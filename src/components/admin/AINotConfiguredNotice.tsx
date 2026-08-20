import React from 'react'

/**
 * Inline admin notice shown on the Users edit form (super_admin only) when no
 * central AI provider key is configured. Surfaces the AI settings instead of
 * leaving them as a silent dead-end. Generation still works once any provider
 * key (central env var or a super_admin's per-account key) is present.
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
      <strong>AI assistant not fully configured.</strong> The AI Provider and AI API Key
      fields are available below (super admin only), but generation will only work once a
      provider key exists. Set <code>GOOGLE_GENERATIVE_AI_API_KEY</code> (or another provider
      key) in your <code>.env</code> for a central org default, or enter a per-account key in
      the field below.
    </div>
  )
}
