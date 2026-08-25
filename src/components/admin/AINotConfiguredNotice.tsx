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
    <div role="alert" className="alert alert-warning text-sm">
      <span>
        <strong>AI features are currently unavailable.</strong> The central AI
        provider is not configured.
      </span>
    </div>
  )
}
