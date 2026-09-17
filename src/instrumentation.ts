/**
 * Server error monitoring — env-gated Sentry.
 *
 * Nothing initializes (and the SDK stays dormant) unless NEXT_PUBLIC_SENTRY_DSN
 * is set, mirroring how SMTP/S3/AI integrations degrade in this project. See
 * .env.example → "Error monitoring".
 */
import * as Sentry from '@sentry/nextjs'

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

export async function register() {
  if (!dsn) return
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('@/lib/sentry/server')
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('@/lib/sentry/edge')
  }
}

export const onRequestError = Sentry.captureRequestError
