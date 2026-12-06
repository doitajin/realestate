'use client'

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getDict } from '@/lib/i18n'
import type { Locale, UserAccount } from '@/lib/types'

interface ToastMessage {
  id: number
  text: string
  tone: 'success' | 'error' | 'info'
}

interface PortalContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
  activeUser: UserAccount | null
  mfaVerified: boolean
  adminClaimRequired: boolean
  authLoaded: boolean
  refreshAuth: () => Promise<void>
  logout: () => Promise<void>
  favoriteIds: number[]
  toggleFavorite: (propertyId: number) => Promise<void>
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void
  t: ReturnType<typeof getDict>
}

const PortalContext = createContext<PortalContextValue | null>(null)

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [activeUser, setActiveUser] = useState<UserAccount | null>(null)
  const [mfaVerified, setMfaVerified] = useState(false)
  const [adminClaimRequired, setAdminClaimRequired] = useState(false)
  const [authLoaded, setAuthLoaded] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<number[]>([])
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, text, tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3500)
  }, [])

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserAccount | null
          mfaVerified: boolean
          adminClaimRequired: boolean
        }
        setActiveUser(data.user)
        setMfaVerified(Boolean(data.mfaVerified))
        setAdminClaimRequired(Boolean(data.adminClaimRequired))
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setAuthLoaded(true)
    }
  }, [])

  useEffect(() => {
    queueMicrotask(() => {
      const savedLocale = window.localStorage.getItem('op_locale') as Locale | null
      const savedTheme = window.localStorage.getItem('op_theme') as 'light' | 'dark' | null
      if (savedLocale === 'ar' || savedLocale === 'en') setLocaleState(savedLocale)
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme)
      void refreshAuth()
    })
  }, [refreshAuth])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    window.localStorage.setItem('op_locale', locale)
  }, [locale])

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
    window.localStorage.setItem('op_theme', theme)
  }, [theme])

  useEffect(() => {
    if (!activeUser) {
      queueMicrotask(() => setFavoriteIds([]))
      return
    }
    fetch('/api/favorites', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { ids: [] }))
      .then((data: { ids?: number[] }) => {
        if (Array.isArray(data.ids)) setFavoriteIds(data.ids)
      })
      .catch(() => {})
  }, [activeUser])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const toggleLocale = useCallback(() => setLocaleState((prev) => (prev === 'en' ? 'ar' : 'en')), [])
  const toggleTheme = useCallback(() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')), [])

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setActiveUser(null)
    setMfaVerified(false)
    setFavoriteIds([])
    showToast(locale === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully')
  }, [locale, showToast])

  const toggleFavorite = useCallback(
    async (propertyId: number) => {
      if (!activeUser) {
        showToast(
          locale === 'ar' ? 'يرجى تسجيل الدخول لحفظ العقارات المفضلة' : 'Sign in to save favorites',
          'info',
        )
        return
      }
      const wasSaved = favoriteIds.includes(propertyId)
      setFavoriteIds((prev) =>
        wasSaved ? prev.filter((id) => id !== propertyId) : [...prev, propertyId],
      )
      try {
        const res = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId }),
        })
        if (res.ok) {
          const data = (await res.json()) as { ids: number[]; state: string }
          setFavoriteIds(data.ids)
          showToast(
            data.state === 'added'
              ? locale === 'ar'
                ? 'تمت الإضافة إلى المفضلة'
                : 'Added to favorites'
              : locale === 'ar'
                ? 'تمت الإزالة من المفضلة'
                : 'Removed from favorites',
          )
        } else {
          setFavoriteIds((prev) =>
            wasSaved ? [...prev, propertyId] : prev.filter((id) => id !== propertyId),
          )
        }
      } catch {
        setFavoriteIds((prev) =>
          wasSaved ? [...prev, propertyId] : prev.filter((id) => id !== propertyId),
        )
      }
    },
    [activeUser, favoriteIds, locale, showToast],
  )

  const t = getDict(locale)

  return (
    <PortalContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        theme,
        toggleTheme,
        activeUser,
        mfaVerified,
        adminClaimRequired,
        authLoaded,
        refreshAuth,
        logout,
        favoriteIds,
        toggleFavorite,
        showToast,
        t,
      }}
    >
      {children}
      <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="rounded-lg border border-[var(--op-border)] bg-[var(--op-surface)] px-4 py-3 text-sm font-medium text-[var(--op-text)] shadow-lg"
          >
            {toast.text}
          </div>
        ))}
      </div>
    </PortalContext.Provider>
  )
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider')
  return ctx
}
