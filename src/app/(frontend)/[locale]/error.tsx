'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import * as Sentry from '@sentry/nextjs'

/**
 * Public-site error boundary. Renders inside the locale layout, so
 * translations are available. Reports to Sentry when configured.
 */
export default function FrontendError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('common')

  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-base-100 p-8 text-center">
      <h1 className="font-display text-2xl font-bold text-base-content">
        {t('errorTitle', { defaultValue: 'Something went wrong' })}
      </h1>
      <p className="max-w-md text-base-content/70">
        {t('errorDescription', {
          defaultValue: 'An unexpected error occurred. Please try again.',
        })}
      </p>
      {error.digest && <p className="text-xs text-base-content/40">Reference: {error.digest}</p>}
      <button type="button" onClick={reset} className="btn btn-primary rounded-xl">
        {t('errorRetry', { defaultValue: 'Try again' })}
      </button>
    </div>
  )
}
