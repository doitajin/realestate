import React from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import MaintenanceGate from '@/components/MaintenanceGate'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata = {
  description: 'Find properties for sale and rent in Oman.',
  title: 'Real Estate Portal — Oman',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })

  return (
    <html lang="en" dir="ltr">
      <body>
        <ExtensionHydrationFix />
        <MaintenanceGate>
          <Header user={user ?? null} />
          <main className="container">{children}</main>
          <Footer />
        </MaintenanceGate>
      </body>
    </html>
  )
}
