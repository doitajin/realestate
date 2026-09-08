import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'

export const dynamic = 'force-dynamic'

export default async function DashboardProfileRedirect() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  const locale = await getLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  if (!user) redirect(lpath('/login'))

  if (user.role === 'admin' || user.role === 'super_admin') {
    // There is no `/admin/account` route — admins previously landed on a 404
    // from the header "Profile" link. `/dashboard/admin` is the
    // role-agnostic staff profile page (it accepts agent/admin/super_admin).
    redirect(lpath('/dashboard/admin'))
  }
  if (user.role === 'agent') {
    redirect(lpath('/dashboard/admin'))
  }
  redirect(lpath('/dashboard/customer/profile'))
}
