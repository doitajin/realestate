'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export const MarkAllReadButton = () => {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={handleClick} disabled={loading}>
      {loading ? 'Marking…' : 'Mark all read'}
    </button>
  )
}
