import { authenticate } from '../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import MfaClient from './MfaClient'

export const dynamic = 'force-dynamic'

export default async function MfaPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect('/dashboard')

  // If MFA is enabled but not yet verified this session, this page is the gate.
  const mfaVerified = false // client handles; server just renders setup/verify
  const fullUser = await payload
    .findByID({ collection: 'users' as any, id: user.id as any, depth: 0, overrideAccess: true })
    .catch(() => null)

  return (
    <div className="max-w-lg mx-auto flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Multi-Factor Authentication</h1>
      <p className="text-sm opacity-70">
        Protect your admin account with a time-based one-time password (TOTP). Use any authenticator app.
      </p>
      <MfaClient
        mfaEnabled={!!fullUser?.mfaEnabled}
        hasSecret={!!fullUser?.mfaSecret}
        secret={fullUser?.mfaSecret ?? ''}
      />
    </div>
  )
}
