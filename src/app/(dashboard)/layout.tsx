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
import { loadCurrencyConfig } from '@/lib/format'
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
  loadCurrencyConfig()

  return (
    <html lang="en">
      <head>
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && <link rel="icon" href={brand.faviconUrl} />}
      </head>
      <body>
        <ExtensionHydrationFix />
        <Header user={user} logoUrl={brand.logoUrl} companyName={brand.companyName} />
        <main className="container dashboard-shell">
          <DashboardNav role={user.role} name={user.name} />
          <div className="dashboard-content">{children}</div>
        </main>
        <Footer />
      </body>
    </html>
  )
}
