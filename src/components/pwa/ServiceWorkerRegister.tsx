'use client'

import { useEffect } from 'react'

/** Registers /sw.js once (storefront only — the SW itself skips /admin and /api). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const register = () =>
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* offline-first is best-effort; never break the page */
      })
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  return null
}
