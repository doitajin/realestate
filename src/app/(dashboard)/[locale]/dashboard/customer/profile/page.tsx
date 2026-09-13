import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'
import { getLocalizedPath } from '@/i18n/path'
import { ProfileForm } from '@/components/ProfileForm'
import { PropertyPreferencesForm } from '@/components/PropertyPreferencesForm'
import { loadCurrencyConfig } from '@/lib/format'
import { avatarUrlFromMedia, type AvatarValue } from '@/lib/avatar'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const locale = await getLocale()
  const [payload, t] = await Promise.all([
    getPayload({ config: await config }),
    getTranslations({ locale, namespace: 'dashboard' }),
  ])
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect(lpath('/login'))

  const full = await payload
    .findByID({ collection: 'users', id: user.id, depth: 1, overrideAccess: true, locale: locale as any })
    .catch(() => null)

  const currency = await loadCurrencyConfig()
  const tp = await getTranslations({ locale, namespace: 'profile' })

  return (
    <div className="dash-content">
      <div>
        <h1 className="dash-page-title">{t('customer.profileTitle')}</h1>
      </div>
      <div className="card dash-panel max-w-md">
        <div className="card-body">
          <h2 className="dash-section-title">{tp('profileTitle')}</h2>
          <ProfileForm
            initial={{
              name: full?.name ?? user.name ?? '',
              email: full?.email ?? '',
              phone: full?.phone ?? '',
              preferredLanguage: full?.preferredLanguage ?? 'en',
              emailVerified: Boolean(full?.emailVerified),
              avatarUrl: avatarUrlFromMedia(full?.avatar as AvatarValue),
            }}
          />
        </div>
      </div>
      <div className="card dash-panel max-w-md">
        <div className="card-body">
          <h2 className="dash-section-title">{tp('propertyPreferences')}</h2>
          <PropertyPreferencesForm
            currencyCode={currency.code}
            initial={{
              buyRentPreference: full?.buyRentPreference ?? 'buy',
              budgetMin: full?.budgetMin ?? null,
              budgetMax: full?.budgetMax ?? null,
              preferredLocations: full?.preferredLocations ?? [],
            }}
          />
        </div>
      </div>
    </div>
  )
}
