import { authenticate } from '../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'

// Server-side maintenance gate (spec §56–62). Reads the site-settings global;
// if maintenance mode is on and the visitor is not an admin/super_admin, the
// public site is replaced with a maintenance notice. Admins can still work.
//
// The data fetch is wrapped in try/catch (no JSX inside it) to satisfy the
// react-hooks/error-boundaries lint rule; rendering happens afterwards.
export default async function MaintenanceGate({ children }: { children: React.ReactNode }) {
  let showMaintenance = false
  let message = ''

  try {
    const payload = await getPayload({ config: await config })
    const settings = await payload
      .findGlobal({ slug: 'site-settings' as any, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (settings?.maintenanceMode) {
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
        <div className="card bg-base-100 shadow max-w-lg w-full">
          <div className="card-body items-center text-center">
            <h1 className="card-title text-2xl">Scheduled Maintenance</h1>
            <p className="text-base-content/70">{message}</p>
          </div>
        </div>
      </main>
    )
  }

  return <>{children}</>
}
