'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'

export const LogoutButton = ({ className }: { className?: string } = {}) => {
  const router = useRouter()
  const locale = useLocale()
  const tNav = useTranslations('nav')
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    setLoading(true)
    try {
      await fetch('/api/users/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // ignore network errors; still redirect to clear UI state
    } finally {
      router.push(getLocalizedPath(locale, '/'))
      router.refresh()
    }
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
