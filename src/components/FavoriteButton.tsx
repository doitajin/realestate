'use client'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

let favoritesPromise: Promise<string[]> | null = null
let favoritesCache: string[] = []

function loadFavorites(): Promise<string[]> {
  if (favoritesPromise) return favoritesPromise
  favoritesPromise = fetch('/api/favorites')
    .then((res) => (res.ok ? res.json() : { ids: [] }))
    .then((data) => {
      favoritesCache = Array.isArray(data.ids) ? data.ids : []
      return favoritesCache
    })
    .catch(() => {
      favoritesCache = []
      return favoritesCache
    })
  return favoritesPromise
}

function updateCache(propertyId: string, active: boolean) {
  const next = new Set(favoritesCache)
  if (active) next.add(propertyId)
  else next.delete(propertyId)
  favoritesCache = Array.from(next)
}

export const FavoriteButton = ({
  propertyId,
  className = '',
}: {
  propertyId: string
  className?: string
}) => {
  const router = useRouter()
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadFavorites().then((ids) => {
      if (cancelled) return
      setActive(ids.includes(propertyId))
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [propertyId])

  const toggle = async () => {
    if (pending) return
    const previous = active
    const next = !active
    setActive(next)
    setPending(true)
    updateCache(propertyId, next)
    try {
      const res = await fetch(
        next ? '/api/favorites' : `/api/favorites?property=${encodeURIComponent(propertyId)}`,
        {
          method: next ? 'POST' : 'DELETE',
          headers: next ? { 'Content-Type': 'application/json' } : undefined,
          body: next ? JSON.stringify({ property: propertyId }) : undefined,
        },
      )
      if (res.status === 401) {
        updateCache(propertyId, false)
        setActive(false)
        router.push(`/login?redirect=/properties`)
        return
      }
      if (!res.ok) throw new Error('favorite request failed')
    } catch {
      setActive(previous)
      updateCache(propertyId, previous)
    } finally {
      setPending(false)
    }
  }

  return (
    <button
      type="button"
      className={`favorite-btn ${active ? 'active' : ''} ${className}`.trim()}
      onClick={toggle}
      aria-pressed={active}
      aria-label={active ? 'Remove from favorites' : 'Add to favorites'}
      disabled={!ready || pending}
    >
      <span className="favorite-heart" aria-hidden>
        {active ? '\u2665' : '\u2661'}
      </span>
      <span>{active ? 'Saved' : 'Save'}</span>
    </button>
  )
}