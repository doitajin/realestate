// Client-side error monitoring — no-ops unless NEXT_PUBLIC_SENTRY_DSN is set.
// Runs before the app becomes interactive (Next instrumentation-client hook).
import * as Sentry from '@sentry/nextjs'

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    sendDefaultPii: false,
  })
}

// Next.js calls this exported hook on every client navigation; Sentry records
// the route transition (withSentryConfig warns when it is missing).
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
