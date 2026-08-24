import { authenticate } from '../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function DashboardProfileRedirect() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')

  if (user.role === 'admin' || user.role === 'super_admin') {
    redirect('/admin/account')
  }
  if (user.role === 'agent') {
    redirect('/dashboard/agent/profile')
  }
  redirect('/dashboard/customer/profile')
}
