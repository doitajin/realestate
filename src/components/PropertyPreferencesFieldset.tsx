'use client'

import { FormField } from '@/components/FormField'
import { FormGrid } from '@/components/FormGrid'
import { useTranslations } from 'next-intl'

type PropertyPreferencesProps = {
  buyRentPreference: string
  budgetMin: string
  budgetMax: string
  preferredLocations: string
  currencyCode: string
  onChange: (field: string, value: string) => void
  onBlur: (field: string) => void
  errors: Record<string, string | undefined>
  touched: Record<string, boolean>
}

export const PropertyPreferencesFieldset = ({
  buyRentPreference,
  budgetMin,
  budgetMax,
  preferredLocations,
  currencyCode,
  onChange,
  onBlur,
  errors,
  touched,
}: PropertyPreferencesProps) => {
  const t = useTranslations('profile')

  return (
    <fieldset className="fieldset border border-base-300 rounded-box p-3">
      <legend className="fieldset-legend text-sm">{t('propertyPreferences')}</legend>
      <FormField label={t('lookingTo')}>
        <select
          className="select select-sm select-bordered"
          value={buyRentPreference}
          onChange={(e) => onChange('buyRentPreference', e.target.value)}
        >
          <option value="buy">{t('buy')}</option>
          <option value="rent">{t('rent')}</option>
          <option value="either">{t('either')}</option>
        </select>
      </FormField>
      <FormGrid cols={2}>
        <FormField label={t('budgetMin', { currency: currencyCode })} error={errors.budgetMin}>
          <input
            className="input input-sm input-bordered"
            type="number"
            min={0}
            value={budgetMin}
            aria-invalid={!!touched.budgetMin && !!errors.budgetMin}
            onBlur={() => onBlur('budgetMin')}
            onChange={(e) => onChange('budgetMin', e.target.value)}
          />
        </FormField>
        <FormField label={t('budgetMax', { currency: currencyCode })} error={errors.budgetMax}>
          <input
            className="input input-sm input-bordered"
            type="number"
            min={0}
            value={budgetMax}
            aria-invalid={!!touched.budgetMax && !!errors.budgetMax}
            onBlur={() => onBlur('budgetMax')}
            onChange={(e) => onChange('budgetMax', e.target.value)}
          />
        </FormField>
      </FormGrid>
      <FormField label={t('preferredLocations')}>
        <input
          className="input input-sm input-bordered"
          value={preferredLocations}
          placeholder={t('preferredLocationsPlaceholder')}
          onChange={(e) => onChange('preferredLocations', e.target.value)}
        />
      </FormField>
    </fieldset>
  )
}
