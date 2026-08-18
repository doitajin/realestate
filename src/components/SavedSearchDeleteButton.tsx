'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export const SavedSearchDeleteButton = ({ id }: { id: number }) => {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Delete this saved search?')) return
    setLoading(true)
    try {
      await fetch(`/api/saved-searches?id=${id}`, { method: 'DELETE' })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={handleDelete} disabled={loading}>
      {loading ? '…' : 'Delete'}
    </button>
  )
}
