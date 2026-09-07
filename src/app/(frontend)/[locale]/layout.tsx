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
import { loadCurrencyConfig, getResolvedCurrencySync } from '@/lib/format'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { ThemeInitScript } from '@/components/ThemeInitScript'
import { ThemeInitRunner } from '@/components/ThemeInitRunner'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'
import { PWAInstallBanner } from '@/components/pwa/PWAInstallBanner'
import { GlobalChatWidget } from '@/components/chat/GlobalChatWidget'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { getMessages, setRequestLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing, getDir, type AppLocale } from '@/i18n/routing'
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
  const themeStyle = themeToCssVars(settings?.theme)

  await loadCurrencyConfig(settings)
  const currency = getResolvedCurrencySync()

  const dir = getDir(locale)
  const appLocale = locale as AppLocale
  void t // reserved for future per-locale metadata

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

  const userWithoutDepth = user
    ? await payload.findByID({
        collection: 'users',
        id: user.id,
        overrideAccess: true,
      }).catch(() => null)
    : null

  console.log('[Avatar Debug] Frontend user ID:', user?.id, 'userWithAvatar.id:', userWithAvatar?.id, 'same as jwt?', userWithAvatar === user, 'full avatar (depth=1):', userWithAvatar?.avatar, 'raw avatar (depth=0):', userWithoutDepth?.avatar, 'userWithAvatar keys:', userWithAvatar ? Object.keys(userWithAvatar).filter(k => !['password', 'mfaSecret', 'emailVerificationToken', 'emailVerificationExpires'].includes(k)) : 'N/A')

  let avatarUrl = null
  if (userWithAvatar?.avatar) {
    if (typeof userWithAvatar.avatar === 'object' && userWithAvatar.avatar !== null) {
      avatarUrl = (userWithAvatar.avatar as any).url ?? null
      if (!avatarUrl && (userWithAvatar.avatar as any).filename) {
        avatarUrl = `/media/${(userWithAvatar.avatar as any).filename}`
      }
    } else if (typeof userWithAvatar.avatar === 'number') {
      try {
        const media = await payload.findByID({
          collection: 'media',
          id: userWithAvatar.avatar,
          overrideAccess: true,
        })
        avatarUrl = media.url ?? null
        if (!avatarUrl && media.filename) {
          avatarUrl = `/media/${media.filename}`
        }
      } catch {
        // ignore media lookup failures
      }
    }
  }
  console.log('[Avatar Debug] Frontend headerUser avatarUrl:', avatarUrl, 'userWithAvatar.avatar:', userWithAvatar?.avatar)

  const headerUser = userWithAvatar
    ? {
        id: userWithAvatar.id,
        name: userWithAvatar.name,
        role: userWithAvatar.role,
        email: userWithAvatar.email,
        avatarUrl,
      }
    : user ?? null

  return (
    <html lang={appLocale} dir={dir} suppressHydrationWarning>
      <head>
        <ThemeInitScript />
        <style id="backend-theme" dangerouslySetInnerHTML={{ __html: themeStyle }} />
        {brand.faviconUrl && (
          <link rel="icon" href={brand.faviconUrl} />
        )}
      </head>
      <body className={`grain ${dir === 'rtl' ? 'font-arabic' : ''}`}>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ThemeInitRunner />
        <ServiceWorkerRegister />
        <NextIntlClientProvider locale={appLocale} messages={messages}>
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
                <GlobalChatWidget />
              </ToastProvider>
            </CurrencyProvider>
          </MaintenanceGate>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}