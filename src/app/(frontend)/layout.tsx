import { authenticate } from '../../lib/auth'
import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import { ToastProvider } from '@/components/Toast'
import MaintenanceGate from '@/components/MaintenanceGate'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { getSiteSettings, themeToCssVars } from '@/lib/siteSettings'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: {
    default: 'RealEstate.om — Find verified properties across Oman',
    template: '%s — RealEstate.om',
  },
  description:
    'Buy, rent, and discover verified properties, projects, and developers across Muscat and Oman.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'),
  openGraph: {
    title: 'RealEstate.om — Find verified properties across Oman',
    description:
      'Buy, rent, and discover verified properties, projects, and developers across Muscat and Oman.',
    type: 'website',
    images: ['/images/hero-villa.png'],
  },
  icons: {
    icon: '/favicon.svg',
  },
}

// themeColor is driven by the backend theme (fallback pine/emerald).
export async function generateViewport(): Promise<Viewport> {
  const settings = await getSiteSettings()
  const primary = settings?.theme?.primary ?? '#146356'
  return {
    themeColor: primary,
    width: 'device-width',
    initialScale: 1,
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())

  // Backend-driven theme: override the static daisyUI tokens at runtime.
  const settings = await getSiteSettings()
  const themeStyle = themeToCssVars(settings?.theme)

  return (
    <html lang="en" dir="ltr">
      <head>
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
      </head>
      <body className="grain">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ExtensionHydrationFix />
        <MaintenanceGate>
          <ToastProvider>
            <Header user={user ?? null} />
            <main id="main" className="container">
              {children}
            </main>
            <Footer />
          </ToastProvider>
        </MaintenanceGate>
      {/* impeccable-live-start */}
<script src="http://localhost:8400/live.js?token=448a700a-6816-436d-bda4-da256bfc4195"></script>
{/* impeccable-live-end */}
</body>
    </html>
  )
}
