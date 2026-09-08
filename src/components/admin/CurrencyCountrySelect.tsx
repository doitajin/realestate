'use client'

import { useMemo } from 'react'
import { useField, useForm, useLocale } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import { SelectInput } from '@payloadcms/ui'
import { currencies } from '@/data/currencies'

const CurrencyCountrySelect: FieldClientComponent = ({ path, field }) => {
  const { value, setValue } = useField<string>({ path: path as string })
  const { dispatchFields } = useForm()
  const locale = useLocale()

  // Payload's client field typing is loose here; narrow to the props we use.
  const fieldMeta = field as unknown as {
    label?: string | Record<string, string>
    required?: boolean
  }

  const options = useMemo(
    () =>
      currencies.map((c) => ({
        label: c.country,
        value: c.country,
      })),
    [],
  )

  const selectedCurrency = useMemo(
    () => currencies.find((c) => c.country === value) ?? null,
    [value],
  )

  const labelText =
    typeof fieldMeta.label === 'string'
      ? fieldMeta.label
      : (fieldMeta.label as Record<string, string> | undefined)?.[
          (locale as { code?: string } | undefined)?.code ?? 'en'
        ] ?? 'Default Country'

  const currentValue = typeof value === 'string' ? value : ''

  return (
    <div className="fieldset">
      <legend className="fieldset-legend">
        {labelText}
        {fieldMeta.required && <span className="text-error">*</span>}
      </legend>
      <SelectInput
        path={path as string}
        name="defaultCountry"
        options={options}
        value={currentValue}
        onChange={(next: unknown) => {
          const option = (Array.isArray(next) ? next[0] : next) as { value?: string } | null
          const match = currencies.find((c) => c.country === option?.value) ?? null
          setValue((option?.value ?? '') as string)
          if (match) {
            dispatchFields({
              type: 'UPDATE',
              path: 'currency.defaultCurrencyCode',
              value: match.code,
            })
            dispatchFields({
              type: 'UPDATE',
              path: 'currency.defaultCurrencyName',
              value: match.name,
            })
            dispatchFields({
              type: 'UPDATE',
              path: 'currency.defaultCurrencySymbol',
              value: match.symbol,
            })
          }
        }}
      />
      {selectedCurrency ? (
        <p className="field-description">
          {selectedCurrency.symbol} — {selectedCurrency.code}
        </p>
      ) : null}
    </div>
  )
}

export default CurrencyCountrySelect
