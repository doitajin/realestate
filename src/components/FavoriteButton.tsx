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

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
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
      className={`group/btn relative p-2.5 rounded-full bg-white/90 hover:bg-white backdrop-blur-md shadow-md hover:shadow-lg transition-all duration-200 border border-base-200/60 flex items-center justify-center text-slate-700 hover:text-primary ${active ? 'text-rose-500 hover:text-rose-600 bg-white shadow-md' : ''} ${className}`.trim()}
      onClick={toggle}
      aria-pressed={active}
      aria-label={active ? 'Remove from favorites' : 'Add to favorites'}
      disabled={!ready || pending}
      title={active ? 'Remove from favorites' : 'Save property'}
    >
      <svg 
        width="18" 
        height="18" 
        viewBox="0 0 24 24" 
        fill={active ? "currentColor" : "none"} 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={`transition-transform duration-200 group-hover/btn:scale-110 ${active ? 'text-rose-500 fill-rose-500' : 'text-slate-600'}`}
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  )
}
