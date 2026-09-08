'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import { FaCookieBite } from 'react-icons/fa6'

export type CookieCategory = 'necessary' | 'analytics' | 'marketing'

export interface CookieConsentState {
  necessary: true
  analytics: boolean
  marketing: boolean
  /** ISO timestamp of the decision. */
  decidedAt: string
  /** Privacy policy version shown when the decision was taken. */
  policyVersion?: string
}

const STORAGE_KEY = 'site.cookie-consent.v1'

const DEFAULTS: CookieConsentState = {
  necessary: true,
  analytics: false,
  marketing: false,
  decidedAt: '',
}

function read(): CookieConsentState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>
    if (!parsed || typeof parsed !== 'object' || !parsed.decidedAt) return null
    return { ...DEFAULTS, ...parsed, necessary: true } as CookieConsentState
  } catch {
    return null
  }
}

interface CookieConsentContextValue {
  consent: CookieConsentState
  /** True once localStorage has been read (before that, nothing may be gated). */
  ready: boolean
  /** True while the banner should still be visible. */
  open: boolean
  setOpen: (open: boolean) => void
  save: (next: Omit<CookieConsentState, 'decidedAt' | 'necessary'>) => void
  has: (category: CookieCategory) => boolean
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null)

export function useCookieConsent(): CookieConsentContextValue {
  const ctx = useContext(CookieConsentContext)
  if (!ctx) {
    // Outside the provider (e.g. a standalone widget) — fail closed on
    // non-essential categories rather than silently enabling tracking.
    return {
      consent: DEFAULTS,
      ready: false,
      open: false,
      setOpen: () => {},
      save: () => {},
      has: (category) => category === 'necessary',
    }
  }
  return ctx
}

export function CookieConsentProvider({
  children,
  policyVersion,
}: {
  children: React.ReactNode
  policyVersion?: string
}) {
  const [consent, setConsent] = useState<CookieConsentState>(DEFAULTS)
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [draft, setDraft] = useState({ analytics: false, marketing: false })
  const t = useTranslations('cookies')
  const locale = useLocale()

  const [hydrated, _setHydrated] = useState(false)

  useEffect(() => {
    let cancelled = false
    const stored = read()
    if (stored) {
      // Defer to microtask so the effect body itself does not synchronously
      // set state (avoids cascading renders).
      Promise.resolve().then(() => {
        if (cancelled) return
        setConsent(stored)
        setDraft({ analytics: stored.analytics, marketing: stored.marketing })
        if (policyVersion && stored.policyVersion && stored.policyVersion !== policyVersion) {
          setOpen(true)
        }
      })
    } else {
      Promise.resolve().then(() => {
        if (!cancelled) setOpen(true)
      })
    }
    Promise.resolve().then(() => {
      if (!cancelled) setReady(true)
    })
    return () => { cancelled = true }
  }, [policyVersion])

  const save = useCallback(
    (next: Omit<CookieConsentState, 'decidedAt' | 'necessary'>) => {
      const value: CookieConsentState = {
        necessary: true,
        analytics: !!next.analytics,
        marketing: !!next.marketing,
        decidedAt: new Date().toISOString(),
        policyVersion: next.policyVersion ?? policyVersion,
      }
      setConsent(value)
      setDraft({ analytics: value.analytics, marketing: value.marketing })
      setOpen(false)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        /* storage disabled — the in-memory value still applies for this session */
      }
    },
    [policyVersion],
  )

  const has = useCallback(
    (category: CookieCategory) => (category === 'necessary' ? true : consent[category]),
    [consent],
  )

  const value = useMemo<CookieConsentContextValue>(
    () => ({ consent, ready, open, setOpen, save, has }),
    [consent, ready, open, save, has],
  )

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      {open && ready && hydrated && (
        <div
          className="fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-4"
          role="region"
          aria-label={t('bannerTitle')}
        >
          <div className="mx-auto max-w-3xl rounded-2xl border border-base-300 bg-base-100 p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 hidden size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
                <FaCookieBite />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-base-content">{t('bannerTitle')}</h2>
                <p className="mt-1 text-xs leading-relaxed text-base-content/70">
                  {t('bannerBody')}
                </p>

                {showDetails && (
                  <ul className="mt-3 space-y-2">
                    <li className="rounded-xl border border-base-200 bg-base-200/40 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-base-content">
                          {t('necessary')}
                        </span>
                        <span className="badge badge-sm badge-ghost">{t('alwaysOn')}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-base-content/60">
                        {t('necessaryDesc')}
                      </p>
                    </li>
                    {(['analytics', 'marketing'] as const).map((category) => (
                      <li
                        key={category}
                        className="rounded-xl border border-base-200 bg-base-200/40 p-3"
                      >
                        <label className="flex cursor-pointer items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-base-content">
                            {t(category)}
                          </span>
                          <input
                            type="checkbox"
                            className="toggle toggle-primary toggle-sm"
                            checked={draft[category]}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, [category]: e.target.checked }))
                            }
                          />
                        </label>
                        <p className="mt-1 text-[11px] leading-relaxed text-base-content/60">
                          {t(`${category}Desc`)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => save({ analytics: true, marketing: true })}
                  >
                    {t('acceptAll')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => save({ analytics: false, marketing: false })}
                  >
                    {t('rejectOptional')}
                  </button>
                  {showDetails ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => save(draft)}
                    >
                      {t('savePreferences')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowDetails(true)}
                    >
                      {t('manage')}
                    </button>
                  )}
                  <a
                    href={getLocalizedPath(locale, '/privacy')}
                    className="link link-hover text-xs text-base-content/60"
                  >
                    {t('policyLink')}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </CookieConsentContext.Provider>
  )
}
