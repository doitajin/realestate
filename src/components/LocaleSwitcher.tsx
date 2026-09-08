'use client'

import { useTransition } from 'react'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { routing, LOCALE_LABELS, type AppLocale } from '@/i18n/routing'

export function LocaleSwitcher() {
  const router = useRouter()
  const pathname = usePathname()
  const currentLocale = useLocale() as AppLocale
  const [pending, startTransition] = useTransition()

  function onSelect(next: AppLocale) {
    if (next === currentLocale) return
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

  return (
    <div className="dropdown dropdown-end">
      <div
        tabIndex={0}
        role="button"
        aria-label="Switch language"
        className="btn btn-sm btn-ghost gap-1.5 normal-case font-medium"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        {/* <span className="hidden sm:inline">{LOCALE_LABELS[currentLocale]}</span> */}
        <span className="sm:hidden uppercase">{currentLocale}</span>
      </div>
      <ul
        tabIndex={-1}
        className="dropdown-content menu bg-base-100 rounded-box z-50 mt-3 w-auto min-w-max max-w-[calc(100vw-2rem)] p-2 shadow-lg border border-base-200"
      >
        {routing.locales.map((loc) => (
          <li key={loc}>
            <button
              type="button"
              onClick={() => onSelect(loc as AppLocale)}
              disabled={pending}
              className={loc === currentLocale ? 'active text-primary font-semibold' : ''}
            >
              <span className="uppercase text-xs opacity-60 w-6">{loc}</span>
              {/* <span>{LOCALE_LABELS[loc as AppLocale]}</span> */}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}