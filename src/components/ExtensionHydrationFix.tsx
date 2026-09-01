'use client'

import { useEffect } from 'react'

declare global {
  interface Window {
    __czGuard?: boolean
  }
}

export function ExtensionHydrationFix() {
  useEffect(() => {
    try {
      const body = document.body
      if (!body) return
      if (body.hasAttribute('cz-shortcut-listen')) {
        body.removeAttribute('cz-shortcut-listen')
      }
      if (window.__czGuard) return
      window.__czGuard = true
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (
            m.type === 'attributes' &&
            m.attributeName === 'cz-shortcut-listen'
          ) {
            document.body.removeAttribute('cz-shortcut-listen')
          }
        }
      })
      observer.observe(body, { attributes: true, attributeFilter: ['cz-shortcut-listen'] })
    } catch {
      /* ignore */
    }
  }, [])

  return null
}