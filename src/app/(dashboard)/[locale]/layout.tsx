import { authenticate } from '@/lib/auth'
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
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing, getDir, type AppLocale } from '@/i18n/routing'
import { getLocalizedPath } from '@/i18n/path'
import '../../(frontend)/[locale]/globals.css'

export const dynamic = 'force-dynamic'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function DashboardLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  setRequestLocale(locale)

  const [payload, settings, brand, messages] = await Promise.all([
    getPayload({ config: await config }),
    getSiteSettings(),
    getSiteBrand(),
    getMessages(),
  ])

  const { user } = await authenticate(payload, await headers())
  if (!user) redirect(getLocalizedPath(locale, '/login'))

  const themeStyle = themeToCssVars(settings?.theme)
  await loadCurrencyConfig()
  const currency = getResolvedCurrencySync()
  const dir = getDir(locale)
  const appLocale = locale as AppLocale

  return (
    <html lang={appLocale} dir={dir} suppressHydrationWarning>
      <head>
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && <link rel="icon" href={brand.faviconUrl} />}
      </head>
      <body className={`grain ${dir === 'rtl' ? 'font-arabic' : ''}`}>
        <NextIntlClientProvider locale={appLocale} messages={messages}>
          <ExtensionHydrationFix />
          <CurrencyProvider value={currency}>
            <Header user={{ ...user, avatarUrl: user?.avatar?.url ?? null }} logoUrl={brand.logoUrl} logoLightUrl={brand.logoLightUrl} logoDarkUrl={brand.logoDarkUrl} companyName={brand.companyName} />
            <main className="container mx-auto max-w-7xl px-4 py-6 lg:py-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="w-full lg:w-64 lg:flex-none">
                  <DashboardNav role={user.role} name={user.name} avatarUrl={user?.avatar?.url ?? null} />
                </div>
                <div className="dashboard-content min-w-0 flex-1 space-y-8">{children}</div>
              </div>
            </main>
            <Footer />
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}