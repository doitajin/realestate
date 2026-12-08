'use client'

import { useTransition } from 'react'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { Check, Globe } from 'lucide-react'
import { routing, LOCALE_LABELS, type AppLocale } from '@/i18n/routing'

export function LocaleSwitcher({ variant = 'dropdown' }: { variant?: 'dropdown' | 'segmented' } = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const currentLocale = useLocale() as AppLocale
  const [pending, startTransition] = useTransition()

  function onSelect(next: AppLocale) {
    if (next === currentLocale) return
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    // Strip current locale prefix (routing.locales), then prepend the new one.
    const segments = pathname.split('/').filter(Boolean)
    if ((routing.locales as readonly string[]).includes(segments[0])) {
      segments.shift()
    }
    const newPath = '/' + [next, ...segments].join('/')
    startTransition(() => {
      router.replace(newPath || '/')
    })
  }

  if (variant === 'segmented') {
    return (
      <div className="join border border-base-300 bg-base-200/60 p-0.5 rounded-xl" role="group" aria-label="Switch language">
        {routing.locales.map((loc) => {
          const active = loc === currentLocale
          return (
            <button
              key={loc}
              type="button"
              onClick={() => onSelect(loc as AppLocale)}
              disabled={pending}
              aria-pressed={active}
              className={`join-item btn btn-sm h-9 min-h-0 px-3 rounded-[10px] border-0 font-medium whitespace-nowrap ${
                active ? 'bg-base-100 text-primary shadow-xs font-semibold' : 'btn-ghost text-base-content/75'
              }`}
            >
              {LOCALE_LABELS[loc as AppLocale]}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="dropdown dropdown-end">
      <div
        tabIndex={0}
        role="button"
        aria-label="Switch language"
        className="btn btn-ghost btn-sm h-9 min-h-0 px-2.5 gap-1.5 normal-case font-medium whitespace-nowrap shrink-0 text-base-content/80 hover:text-base-content"
      >
        <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="uppercase text-xs font-semibold tracking-wide">{currentLocale}</span>
      </div>
      <ul
        tabIndex={-1}
        className="dropdown-content menu bg-base-100 rounded-xl z-[60] mt-2 w-44 max-w-[calc(100vw-1.5rem)] p-1.5 shadow-lg border border-base-200"
      >
        {routing.locales.map((loc) => {
          const active = loc === currentLocale
          return (
            <li key={loc}>
              <button
                type="button"
                onClick={() => onSelect(loc as AppLocale)}
                disabled={pending}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                  active ? 'bg-primary/10 text-primary font-semibold' : 'text-base-content/85'
                }`}
              >
                <span>{LOCALE_LABELS[loc as AppLocale]}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}