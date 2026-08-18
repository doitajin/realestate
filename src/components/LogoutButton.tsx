'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export const LogoutButton = () => {
  const router = useRouter()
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
      router.push('/')
      router.refresh()
    }
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm w-full justify-start" onClick={handleLogout} disabled={loading}>
      {loading ? 'Logging out…' : 'Logout'}
    </button>
  )
}
