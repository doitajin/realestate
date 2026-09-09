import { authenticateFirstFactor } from '@/lib/auth'
import { isMfaVerified } from '@/lib/mfaSession'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const dynamic = 'force-dynamic'

export default async function DashboardIndex() {
  const payload = await getPayload({ config: await config })
  const hdrs = await headers()
  // First factor only, so MFA-enabled admins land on the unlock page instead
  // of looping back to /login.
  const { user } = await authenticateFirstFactor(payload, hdrs)
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))

  if (user.role === 'admin' || user.role === 'super_admin') {
    if (user.mfaEnabled && !isMfaVerified(user, hdrs, payload.secret)) {
      redirect(lpath('/dashboard/mfa'))
    }
    redirect(lpath('/dashboard/admin'))
  }
  if (user.role === 'agent') {
    redirect(lpath('/dashboard/agent'))
  }
  redirect(lpath('/dashboard/customer'))
}
