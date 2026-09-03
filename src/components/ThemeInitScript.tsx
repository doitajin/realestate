'use client'

import { useServerInsertedHTML } from 'next/navigation'

const code = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`

export function ThemeInitScript() {
  // Inject via the SSR stream (outside React's client-managed tree) so the
  // script runs before hydration: no theme flash, and no React 19
  // "script tag while rendering component" error. next/script with
  // beforeInteractive still renders inside the React tree and warns.
  useServerInsertedHTML(() => (
    <script id="theme-init" dangerouslySetInnerHTML={{ __html: code }} />
  ))

  return null
}