import { authenticate } from '@/lib/auth'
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
import { getAISettings, isAIConfigured, isAIPluginConfigured } from '@/lib/ai/config'
import { buildSiteJsonLd } from '@/lib/siteJsonLd'
import { loadCurrencyConfig, getResolvedCurrencySync } from '@/lib/format'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { ThemeInitScript } from '@/components/ThemeInitScript'
import { PublicEnvScript } from '@/components/PublicEnvScript'
import { ThemeInitRunner } from '@/components/ThemeInitRunner'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'
import { PWAInstallBanner } from '@/components/pwa/PWAInstallBanner'
import { GlobalChatWidget } from '@/components/chat/GlobalChatWidget'
import { CookieConsentProvider } from '@/components/consent/CookieConsent'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { getMessages, setRequestLocale, getTranslations } from 'next-intl/server'
import { routing, getDir, type AppLocale } from '@/i18n/routing'
import { isPropertyDetailRoute } from '@/i18n/path'
import { notFound } from 'next/navigation'
import { resolveAvatarUrl, type AvatarValue } from '@/lib/avatar'
import './globals.css'

export const dynamic = 'force-dynamic'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const base = await buildPageMetadata()
  const brand = await getSiteBrand().catch(() => null)
  const appleIcon = brand?.pwaIcon?.url ? '/api/pwa-icon?size=180' : '/apple-touch-icon.png'
  return {
    ...base,
    appleWebApp: { capable: true, statusBarStyle: 'default' },
    icons: {
      // Without a declared `icon`, browsers probe `/favicon.ico`, which this app
      // does not serve (only `/favicon.svg` exists) → a 404 on every page load.
      // When a brand favicon is configured, <head> renders its own
      // `<link rel="icon">` instead, so only add the fallback when there is none.
      ...(brand?.faviconUrl ? {} : { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }] }),
      apple: [{ url: appleIcon, sizes: '180x180', type: 'image/png' }],
    },
  }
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

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  setRequestLocale(locale)

  const [payload, settings, brand, messages, t] = await Promise.all([
    getPayload({ config: await config }),
    getSiteSettings(),
    getSiteBrand(),
    getMessages(),
    getTranslations({ locale, namespace: 'common' }),
  ])

  const { user } = await authenticate(payload, await headers())
  // Property detail pages render their own listing-scoped assistant in the
  // sidebar; the global floating concierge would sit on top of it.
  const aiAvailable = isAIPluginConfigured() && !(await isPropertyDetailRoute())
  const themeStyle = themeToCssVars(settings?.theme)

  await loadCurrencyConfig(settings)
  const currency = getResolvedCurrencySync()

  const dir = getDir(locale)
  const appLocale = locale as AppLocale
  void t // reserved for future per-locale metadata

  // depth: 1 populates the `avatar` upload relation.
  const userWithAvatar = user
    ? await payload
        .findByID({
          collection: 'users',
          id: user.id,
          depth: 1,
          overrideAccess: true,
        })
        .catch((err) => {
          console.error('Frontend layout: failed to fetch user with avatar:', err)
          return user
        })
    : null

  const avatarUrl = await resolveAvatarUrl(payload, userWithAvatar?.avatar as AvatarValue)

  const headerUser = userWithAvatar
    ? {
        id: userWithAvatar.id,
        name: userWithAvatar.name,
        role: userWithAvatar.role,
        email: userWithAvatar.email,
        avatarUrl,
      }
    : user ?? null

  // Site-wide Organization + WebSite schema, from the Site Settings global.
  const siteJsonLd = buildSiteJsonLd(settings)

  return (
    <html lang={appLocale} dir={dir} suppressHydrationWarning>
      <head>
        {/* Preconnect to font providers to eliminate DNS+TLS latency from FCP critical path */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* DNS-prefetch for third-party analytics so the first request is faster */}
        <link rel="dns-prefetch" href="https://systerp.com" />
        <link rel="dns-prefetch" href="https://static.cloudflareinsights.com" />
        <PublicEnvScript />
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && (
          <link rel="icon" href={brand.faviconUrl} />
        )}
        {siteJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
            // `\u003c` keeps a `</script>` sequence inside a CMS value from closing the tag.
            __html: JSON.stringify(siteJsonLd).replace(/</g, '\\u003c'),
          }}
          />
        )}
      </head>
      <body className={`grain ${dir === 'rtl' ? 'font-arabic' : ''}`} suppressHydrationWarning>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ThemeInitRunner />
        <ServiceWorkerRegister />
        <NextIntlClientProvider locale={appLocale} messages={messages}>
          <CookieConsentProvider policyVersion={settings?.legal?.privacyPolicyVersion}>
            <PWAInstallBanner />
            <ExtensionHydrationFix />
            <MaintenanceGate>
              <CurrencyProvider value={currency}>
                <ToastProvider>
                  <Header
                    user={headerUser}
                    logoUrl={brand.logoUrl}
                    logoLightUrl={brand.logoLightUrl}
                    logoDarkUrl={brand.logoDarkUrl}
                    companyName={brand.companyName}
                  />
                  <main id="main">{children}</main>
                  <Footer />
                  {aiAvailable && <GlobalChatWidget />}
                </ToastProvider>
              </CurrencyProvider>
            </MaintenanceGate>
          </CookieConsentProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}