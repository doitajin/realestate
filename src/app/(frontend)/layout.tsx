import { authenticate } from '../../lib/auth'
import React from 'react'
import type { Viewport } from 'next'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import { ToastProvider } from '@/components/Toast'
import MaintenanceGate from '@/components/MaintenanceGate'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { getSiteSettings, getSiteBrand, themeToCssVars, buildPageMetadata } from '@/lib/siteSettings'
import { loadCurrencyConfig } from '@/lib/format'
import { ThemeInitScript } from '@/components/ThemeInitScript'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata = await buildPageMetadata()

// Make price formatting currency-aware for this whole request.
loadCurrencyConfig()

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

  // Backend-driven theme + brand: override the static daisyUI tokens and render
  // the CMS logo/favicon at runtime.
  const settings = await getSiteSettings()
  const themeStyle = themeToCssVars(settings?.theme)
  const brand = await getSiteBrand()

  return (
    <html lang="en" dir="ltr">
      <head>
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && (
          <link rel="icon" href={brand.faviconUrl} />
        )}
      </head>
      <body className="grain">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ExtensionHydrationFix />
        <MaintenanceGate>
          <ToastProvider>
            <Header user={user ?? null} logoUrl={brand.logoUrl} companyName={brand.companyName} />
            <main id="main" className="container mx-auto">
              {children}
            </main>
            <Footer />
          </ToastProvider>
        </MaintenanceGate>
      </body>
    </html>
  )
}
