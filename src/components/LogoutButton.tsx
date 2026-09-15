'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import { hardNavigate } from '@/lib/sessionNav'

export const LogoutButton = ({ className }: { className?: string } = {}) => {
  const locale = useLocale()
  const tNav = useTranslations('nav')
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    setLoading(true)
    try {
      // `/api/logout` is this app's own teardown: it ends the Payload session
      // *and* clears the MFA cookies. Payload's built-in `/api/users/logout`
      // only clears `payload-token`, leaving an 8h `mfa_verified` cookie behind.
      // `redirect: 'manual'` — the route answers 303; the Set-Cookie headers are
      // still applied, we just do not want fetch to follow it and render /login.
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
        redirect: 'manual',
      })
    } catch {
      // Ignore network errors. The hard navigation below re-reads the real
      // session from the server, so a failed teardown lands the user on a
      // correctly-rendered page rather than a lying one.
    }
    // Full page load, never `router.push` + `router.refresh()` — the Router
    // Cache still holds the signed-in layout payload. See src/lib/sessionNav.ts.
    hardNavigate(getLocalizedPath(locale, '/'))
  }

  return (
    <button
      type="button"
      className={className || 'btn btn-ghost btn-sm w-full justify-start'}
      onClick={handleLogout}
      disabled={loading}
    >
      {loading ? '…' : tNav('logout')}
    </button>
  )
}
