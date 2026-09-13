import { getTranslations } from 'next-intl/server'
import { formatPrice } from '@/lib/format'

export type PropertyPreferencesInput = {
  buyRentPreference?: string | null
  budgetMin?: number | null
  budgetMax?: number | null
  preferredLocations?: string[] | null
}

/**
 * Read-only view of a customer's house-hunting preferences, for staff-facing
 * pages (agent lead detail, admin views). The customer's own editable form is
 * `PropertyPreferencesForm`; this is the "at a glance" counterpart so an agent
 * can see what a lead is actually looking for without leaving the lead record.
 *
 * Renders nothing when the customer has set no preferences, so callers can drop
 * it into a page unconditionally.
 */
export const PropertyPreferencesSummary = async ({
  prefs,
  locale = 'en',
}: {
  prefs: PropertyPreferencesInput | null | undefined
  locale?: string
}) => {
  const locations = Array.isArray(prefs?.preferredLocations)
    ? prefs!.preferredLocations.filter((l): l is string => typeof l === 'string' && !!l.trim())
    : []

  const hasBuyRent = !!prefs?.buyRentPreference
  const hasBudget = prefs?.budgetMin != null || prefs?.budgetMax != null
  const hasLocations = locations.length > 0

  if (!hasBuyRent && !hasBudget && !hasLocations) return null

  const t = await getTranslations({ locale, namespace: 'profile' })

  const intentLabel =
    prefs?.buyRentPreference === 'buy'
      ? t('buy')
      : prefs?.buyRentPreference === 'rent'
        ? t('rent')
        : prefs?.buyRentPreference === 'either'
          ? t('either')
          : null

  // Budget reads more naturally as a range: "150,000 – 250,000 OMR", with
  // open-ended variants when only one bound is set.
  let budgetLabel: string | null = null
  if (hasBudget) {
    const min = prefs?.budgetMin != null ? formatPrice(Number(prefs.budgetMin), undefined, locale) : null
    const max = prefs?.budgetMax != null ? formatPrice(Number(prefs.budgetMax), undefined, locale) : null
    if (min && max) budgetLabel = t('budgetRange', { min, max })
    else if (min) budgetLabel = t('budgetFrom', { min })
    else if (max) budgetLabel = t('budgetUpTo', { max })
  }

  const rows: { label: string; value: string }[] = []
  if (intentLabel) rows.push({ label: t('lookingTo'), value: intentLabel })
  if (budgetLabel) rows.push({ label: t('budget'), value: budgetLabel })
  if (hasLocations) rows.push({ label: t('preferredLocations'), value: locations.join(', ') })

  return (
    <div className="rounded-box border border-base-300 bg-base-200/40 p-3">
      <h3 className="text-sm font-semibold text-base-content mb-2">{t('propertyPreferences')}</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-xs uppercase tracking-wide text-base-content/60">{r.label}</dt>
            <dd className="font-semibold text-base-content">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
