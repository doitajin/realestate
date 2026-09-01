import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { generateBase32Secret } from '@/lib/totp'
import MfaClient from './MfaClient'

export const dynamic = 'force-dynamic'

export default async function MfaPage() {
  const payload = await getPayload({ config: await config })
  const hdrs = await headers()
  const { user } = await authenticate(payload, hdrs)
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  const mfaCookie = hdrs.get('cookie')?.match(/mfa_verified=([^;]+)/)?.[1]
  const isSessionVerified = mfaCookie === String(user.id)

  let fullUser = await payload
    .findByID({ collection: 'users' as any, id: user.id as any, depth: 0, overrideAccess: true })
    .catch(() => null)

  let secret = fullUser?.mfaSecret ?? ''
  let mfaEnabled = !!fullUser?.mfaEnabled

  // If the user has no secret yet, generate one on the fly so the QR code can render immediately
  if (!secret) {
    secret = generateBase32Secret(20)
    await payload.update({
      collection: 'users' as any,
      id: user.id as any,
      data: { mfaSecret: secret, mfaEnabled: false } as any,
      overrideAccess: true,
    })
  }

  return (
    <MfaClient
      userEmail={user.email ?? ''}
      mfaEnabled={mfaEnabled}
      hasSecret={!!secret}
      initialSecret={secret}
      isSessionVerified={isSessionVerified}
    />
  )
}
