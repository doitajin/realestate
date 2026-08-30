import { authenticate } from '../../lib/auth'
import React from 'react'
import type { Viewport, Metadata } from 'next'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ExtensionHydrationFix } from '@/components/ExtensionHydrationFix'
import { ToastProvider } from '@/components/Toast'
import MaintenanceGate from '@/components/MaintenanceGate'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { getSiteSettings, getSiteBrand, themeToCssVars, buildPageMetadata } from '@/lib/siteSettings'
import { loadCurrencyConfig, getResolvedCurrencySync } from '@/lib/format'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { ThemeInitScript } from '@/components/ThemeInitScript'
import { GlobalChatWidget } from '@/components/chat/GlobalChatWidget'
import './globals.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata()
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

  const [payload, settings, brand] = await Promise.all([
    getPayload({ config: await config }),
    getSiteSettings(),
    getSiteBrand(),
  ])

  const { user } = await authenticate(payload, await headers())
  const themeStyle = themeToCssVars(settings?.theme)

  // Derive currency from the already-fetched site settings (no extra DB call).
  // loadCurrencyConfig() is still called so formatPrice() works everywhere.
  await loadCurrencyConfig(settings)
  const currency = getResolvedCurrencySync()

  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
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
          <CurrencyProvider value={currency}>
            <ToastProvider>
              <Header user={user ?? null} logoUrl={brand.logoUrl} companyName={brand.companyName} />
              <main id="main">
                {children}
              </main>
              <Footer />
              <GlobalChatWidget />
            </ToastProvider>
          </CurrencyProvider>
        </MaintenanceGate>
      </body>
    </html>
  )
}
