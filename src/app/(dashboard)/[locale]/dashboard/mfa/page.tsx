import { authenticateFirstFactor } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { isMfaVerified } from '@/lib/mfaSession'
import MfaClient from './MfaClient'

export const dynamic = 'force-dynamic'

export default async function MfaPage() {
  const payload = await getPayload({ config: await config })
  const hdrs = await headers()
  const { user } = await authenticateFirstFactor(payload, hdrs)
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))
  if (user.role !== 'super_admin' && user.role !== 'admin') redirect(lpath('/dashboard'))

  const isSessionVerified = isMfaVerified(user, hdrs, payload.secret)

  return (
    <MfaClient
      userEmail={user.email ?? ''}
      mfaEnabled={!!user.mfaEnabled}
      initialSecret=""
      isSessionVerified={isSessionVerified}
    />
  )
}
