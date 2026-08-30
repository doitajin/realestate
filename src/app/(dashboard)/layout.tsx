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
import { getSiteSettings, getSiteBrand, themeToCssVars } from '@/lib/siteSettings'
import { loadCurrencyConfig, getResolvedCurrencySync } from '@/lib/format'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { ThemeInitScript } from '@/components/ThemeInitScript'
import './../(frontend)/globals.css'

export const dynamic = 'force-dynamic'

export default async function DashboardLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user) redirect('/login')

  // Backend-driven theme + brand: same override as the public site.
  const settings = await getSiteSettings()
  const themeStyle = themeToCssVars(settings?.theme)
  const brand = await getSiteBrand()
  await loadCurrencyConfig()
  const currency = getResolvedCurrencySync()

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && <link rel="icon" href={brand.faviconUrl} />}
      </head>
      <body>
        <ExtensionHydrationFix />
        <CurrencyProvider value={currency}>
          <Header user={user} logoUrl={brand.logoUrl} companyName={brand.companyName} />
          <main className="container mx-auto max-w-7xl px-4 py-6 lg:py-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
              <div className="w-full lg:w-64 lg:flex-none">
                <DashboardNav role={user.role} name={user.name} />
              </div>
              <div className="dashboard-content min-w-0 flex-1 space-y-8">{children}</div>
            </div>
          </main>
          <Footer />
        </CurrencyProvider>
      </body>
    </html>
  )
}
