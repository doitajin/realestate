'use client'

import { useLayoutEffect } from 'react'

const code = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`

export function ThemeInitRunner() {
  useLayoutEffect(() => {
    const template = document.getElementById('theme-init')
    if (template && template.innerHTML) {
      const script = document.createElement('script')
      script.textContent = template.innerHTML
      document.head.appendChild(script)
    }
  }, [])

  return null
}