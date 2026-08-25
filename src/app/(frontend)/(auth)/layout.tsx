import { authenticate } from '@/lib/auth'
import React from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function AuthLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (user) redirect('/dashboard')
  return <>{children}</>
}
