'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { makePropertyPreferencesSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import { PropertyPreferencesFieldset } from '@/components/PropertyPreferencesFieldset'
import { useTranslations } from 'next-intl'

type Initial = {
  buyRentPreference: string
  budgetMin: number | null
  budgetMax: number | null
  preferredLocations: string[]
}

/** Customer-only house-hunting preferences, saved independently of the profile. */
export const PropertyPreferencesForm = ({
  initial,
  currencyCode = 'OMR',
}: {
  initial: Initial
  currencyCode?: string
}) => {
  const t = useTranslations('profile')
  const tValidation = useTranslations('validation')
  const router = useRouter()
  const [buyRentPreference, setBuyRentPreference] = useState(initial.buyRentPreference)
  const [budgetMin, setBudgetMin] = useState(initial.budgetMin?.toString() ?? '')
  const [budgetMax, setBudgetMax] = useState(initial.budgetMax?.toString() ?? '')
  const [preferredLocations, setPreferredLocations] = useState(
    (initial.preferredLocations ?? []).join(', '),
  )
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const getValues = () => ({
    buyRentPreference,
    budgetMin: budgetMin === '' ? null : budgetMin,
    budgetMax: budgetMax === '' ? null : budgetMax,
    preferredLocations: preferredLocations
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  })
  const { err, validateAll, revalidate, setServerError: setFieldError } = useInlineForm(
    makePropertyPreferencesSchema(tValidation),
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    setSuccess(false)
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyRentPreference: parsed.data.buyRentPreference,
          budgetMin: parsed.data.budgetMin ?? null,
          budgetMax: parsed.data.budgetMax ?? null,
          preferredLocations: parsed.data.preferredLocations ?? [],
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? t('couldNotUpdate'))
        else setServerError(data?.error || t('couldNotUpdate'))
        return
      }
      setSuccess(true)
      router.refresh()
    } catch {
      setServerError(t('genericError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-2xl" noValidate>
      <PropertyPreferencesFieldset
        buyRentPreference={buyRentPreference}
        budgetMin={budgetMin}
        budgetMax={budgetMax}
        preferredLocations={preferredLocations}
        currencyCode={currencyCode}
        onChange={(field, value) => {
          setSuccess(false)
          if (field === 'buyRentPreference') setBuyRentPreference(value)
          else if (field === 'budgetMin') setBudgetMin(value)
          else if (field === 'budgetMax') setBudgetMax(value)
          else if (field === 'preferredLocations') setPreferredLocations(value)
        }}
        onBlur={(field) => {
          setTouched((prev) => ({ ...prev, [field]: true }))
          revalidate(field)
        }}
        errors={{
          budgetMin: err('budgetMin'),
          budgetMax: err('budgetMax'),
        }}
        touched={{
          budgetMin: touched.budgetMin,
          budgetMax: touched.budgetMax,
        }}
      />
      <button type="submit" className="btn btn-sm btn-primary self-start" disabled={loading}>
        {loading ? t('savingChanges') : t('saveChanges')}
      </button>
      <InlineError message={err('_')} />
      {serverError && <p className="text-error text-sm">{serverError}</p>}
      {success && <p className="text-success text-sm">{t('profileUpdated')}</p>}
    </form>
  )
}
