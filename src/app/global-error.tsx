'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

/**
 * Root error boundary — catches anything not handled by a closer error.tsx.
 * Reports to Sentry when configured (NEXT_PUBLIC_SENTRY_DSN); always renders a
 * safe recovery UI so a crashed page never leaves a blank screen. This boundary
 * replaces the root layout, so it must render its own <html>/<body> and cannot
 * rely on locale providers — the copy is intentionally plain English.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-base-100 p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-base-content">Something went wrong</h1>
          <p className="max-w-md text-base-content/70">
            An unexpected error occurred. Please try again — if the problem persists, contact support.
          </p>
          {error.digest && <p className="text-xs text-base-content/40">Reference: {error.digest}</p>}
          <button type="button" onClick={reset} className="btn btn-primary rounded-xl">
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
