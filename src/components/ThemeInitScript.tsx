'use client'

import { useRef } from 'react'
import { useServerInsertedHTML } from 'next/navigation'

const code = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`

export function ThemeInitScript() {
  const inserted = useRef(false)

  // Inject once via the SSR stream (outside React's client-managed tree) so
  // the script runs before hydration without duplicating across streaming flushes.
  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true
    return <script id="theme-init" dangerouslySetInnerHTML={{ __html: code }} />
  })

  return null
}