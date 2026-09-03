'use client'

import { useCallback, useEffect, useState } from 'react'
import { FaDownload, FaXmark } from 'react-icons/fa6'
import { useTranslations } from 'next-intl'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'pwa-install-dismissed'

/**
 * Dismissible "Install app" banner. Appears only when the browser fires
 * `beforeinstallprompt` (i.e. the app is actually installable) and the user
 * hasn't dismissed it or installed already.
 */
export function PWAInstallBanner() {
  const t = useTranslations('pwa')
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return
    if (sessionStorage.getItem(DISMISS_KEY)) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
      setVisible(true)
    }
    const onInstalled = () => {
      setDeferred(null)
      setVisible(false)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const dismiss = useCallback(() => {
    setVisible(false)
    try {
      sessionStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* ignore */
    }
  }, [])

  const install = useCallback(async () => {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }))
    if (outcome === 'accepted') setVisible(false)
    setDeferred(null)
  }, [deferred])

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t('title')}
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl bg-base-100 p-4 shadow-2xl ring-1 ring-base-300 sm:inset-x-auto sm:bottom-6 sm:end-6 sm:mx-0 sm:w-[360px]"
    >
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-content">
          <FaDownload className="text-sm" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold text-base-content">{t('title')}</p>
          <p className="mt-0.5 text-xs text-base-content/70">{t('body')}</p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" onClick={install} className="btn btn-primary btn-sm">
              {t('install')}
            </button>
            <button type="button" onClick={dismiss} className="btn btn-ghost btn-sm">
              {t('dismiss')}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="btn btn-ghost btn-xs btn-circle shrink-0"
          aria-label={t('dismiss')}
        >
          <FaXmark />
        </button>
      </div>
    </div>
  )
}
