import { authenticate } from '../lib/auth'
import { headers } from 'next/headers'
import { getSiteSettings } from '@/lib/siteSettings'

// Server-side maintenance gate (spec §56–62). Reads the site-settings global;
// if maintenance mode is on and the visitor is not an admin/super_admin, the
// public site is replaced with a maintenance notice. Admins can still work.
//
// Uses the shared getSiteSettings() cache so this component shares the same
// DB query already made by the root layout — zero extra database roundtrips.
export default async function MaintenanceGate({ children }: { children: React.ReactNode }) {
  let showMaintenance = false
  let message = ''

  try {
    const settings = await getSiteSettings()
    if (settings?.maintenanceMode) {
      const { getPayload } = await import('payload')
      const config = (await import('@/payload.config')).default
      const payload = await getPayload({ config: await config })
      const { user } = await authenticate(payload, await headers())
      const isAdmin = !!user && (user.role === 'super_admin' || user.role === 'admin')
      if (!isAdmin) {
        showMaintenance = true
        message =
          (settings as any).maintenanceMessage ||
          'We are currently performing scheduled maintenance. Please check back shortly.'
      }
    }
  } catch {
    // If settings can't be read, fail open (don't break the site).
  }

  if (showMaintenance) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-base-200 p-6">
        <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60 max-w-lg w-full">
          <div className="card-body items-center text-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2-2 2.6-2.6Z" />
              </svg>
            </span>
            <h1 className="card-title text-2xl justify-center">Scheduled Maintenance</h1>
            <p className="text-base-content/70">{message}</p>
            <span className="badge badge-soft badge-primary">We&apos;ll be back shortly</span>
          </div>
        </div>
      </main>
    )
  }

  return <>{children}</>
}
