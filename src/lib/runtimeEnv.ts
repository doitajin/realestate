/**
 * Runtime-configurable public environment values.
 *
 * Next.js inlines `NEXT_PUBLIC_*` variables into the JS bundle at `next build`.
 * A Docker image that is built once and then deployed with a different
 * `SERVER_URL` therefore keeps serving the build-time value (typically
 * `http://localhost:3000`) in every client bundle and in any server-side read
 * of `process.env.NEXT_PUBLIC_SERVER_URL`.
 *
 * This module restores runtime configurability with two mechanisms:
 *
 *  - Server: values are read from `process.env` at request time, so `SERVER_URL`
 *    (the runtime knob) always wins over the build-time `NEXT_PUBLIC_SERVER_URL`.
 *  - Client: the root layouts render `<PublicEnvScript />`, which re-publishes
 *    the live process environment on `window.__ENV__`. Client code reads that
 *    first and falls back to the inlined value.
 */

import { getServerUrl } from '@/lib/serverUrl'

/** Public keys that must stay runtime-overridable. */
export const RUNTIME_PUBLIC_KEYS = ['NEXT_PUBLIC_SERVER_URL'] as const

export type RuntimePublicKey = (typeof RUNTIME_PUBLIC_KEYS)[number]

export type RuntimePublicEnv = Partial<Record<RuntimePublicKey, string>>

declare global {
  interface Window {
    __ENV__?: RuntimePublicEnv
  }
}

/** Read a public env value, preferring the runtime-injected value in the browser. */
export function getPublicEnv(key: RuntimePublicKey): string | undefined {
  if (typeof window !== 'undefined') {
    if (!window.__ENV__ && typeof document !== 'undefined') {
      try {
        const meta = document.querySelector('meta[name="runtime-env"]')?.getAttribute('content')
        if (meta) {
          window.__ENV__ = JSON.parse(meta) as RuntimePublicEnv
        }
      } catch {
        /* ignore malformed runtime-env meta */
      }
    }
    const injected = window.__ENV__?.[key]
    if (injected) return injected
  }
  const value = process.env[key]
  return value || undefined
}

/**
 * Collect the values to publish to the browser. Server-only: call from a server
 * component (`<PublicEnvScript />`) so it runs per request with live env.
 */
export function readRuntimePublicEnv(): RuntimePublicEnv {
  const env: RuntimePublicEnv = {}
  for (const key of RUNTIME_PUBLIC_KEYS) {
    // `SERVER_URL` is the runtime-equivalent of `NEXT_PUBLIC_SERVER_URL`.
    const value =
      key === 'NEXT_PUBLIC_SERVER_URL'
        ? process.env.SERVER_URL || process.env.NEXT_PUBLIC_SERVER_URL
        : process.env[key]
    if (value) env[key] = value
  }
  return env
}

/**
 * Origin of this deployment (e.g. `https://portal.example.com`).
 *
 * - Server: `SERVER_URL` → `NEXT_PUBLIC_SERVER_URL` → `http://localhost:3000`.
 * - Browser: `window.__ENV__` → inlined `NEXT_PUBLIC_SERVER_URL` → `window.location.origin`.
 */
export function getRuntimeServerUrl(): string {
  if (typeof window !== 'undefined') {
    const configured = getPublicEnv('NEXT_PUBLIC_SERVER_URL')
    if (configured) {
      try {
        return new URL(configured).origin
      } catch {
        /* fall through to the current location */
      }
    }
    return window.location.origin
  }

  try {
    return getServerUrl()
  } catch {
    return 'http://localhost:3000'
  }
}
