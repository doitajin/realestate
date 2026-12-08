'use client'

import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener('themechange', cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener('themechange', cb)
  }
}

const getSnapshot = () => document.documentElement.getAttribute('data-theme') === 'dark'
const getServerSnapshot = () => false

export function ThemeToggle({ className = '' }: { className?: string } = {}) {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const toggle = () => {
    const next = !dark
    if (next) document.documentElement.setAttribute('data-theme', 'dark')
    else document.documentElement.removeAttribute('data-theme')
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event('themechange'))
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`btn btn-ghost btn-circle h-9 w-9 min-h-0 text-base-content/75 hover:text-base-content shrink-0 ${className}`.trim()}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      suppressHydrationWarning
    >
      {dark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  )
}
