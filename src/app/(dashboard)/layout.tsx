import { authenticate } from '../../lib/auth'
import React from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { DashboardNav } from '@/components/DashboardNav'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import './../(frontend)/globals.css'

export default async function DashboardLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')

  return (
    <html lang="en">
      <body>
        <ExtensionHydrationFix />
        <Header user={user} />
        <main className="container dashboard-shell">
          <DashboardNav role={user.role} name={user.name} />
          <div className="dashboard-content">{children}</div>
        </main>
        <Footer />
      </body>
    </html>
  )
}
