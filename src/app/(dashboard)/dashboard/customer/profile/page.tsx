import { authenticate } from '../../../../../lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ProfileForm } from '@/components/ProfileForm'
import { loadCurrencyConfig } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, await headers())
  if (!user || user.role !== 'customer') redirect('/login')

  const full = await payload
    .findByID({ collection: 'users', id: user.id, depth: 0, user })
    .catch(() => null)

  const currency = await loadCurrencyConfig()

  return (
    <div className="dashboard">
      <h1>My Profile</h1>
      <div className="card bg-base-100 shadow-sm p-4 max-w-md">
        <ProfileForm
          showPropertyPreferences={true}
          currencyCode={currency.code}
          initial={{
            name: full?.name ?? user.name ?? '',
            email: full?.email ?? '',
            phone: full?.phone ?? '',
            preferredLanguage: full?.preferredLanguage ?? 'en',
            emailVerified: Boolean(full?.emailVerified),
            buyRentPreference: full?.buyRentPreference ?? 'buy',
            budgetMin: full?.budgetMin ?? null,
            budgetMax: full?.budgetMax ?? null,
            preferredLocations: full?.preferredLocations ?? [],
          }}
        />
      </div>
    </div>
  )
}
