'use client'

import { useMemo } from 'react'
import { useField, useForm, useLocale } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import { SelectInput } from '@payloadcms/ui'
import { currencies } from '@/data/currencies'

const CurrencyCountrySelect: FieldClientComponent = ({ path, field }) => {
  const { value, setValue } = useField<string>({ path })
  const { dispatchFields } = useForm()
  const locale = useLocale()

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
    typeof field.label === 'string'
      ? field.label
      : (field.label as Record<string, string> | undefined)?.[(locale as { code?: string } | undefined)?.code ?? 'en'] ??
        'Default Country'

  return (
    <div className="fieldset">
      <legend className="fieldset-legend">
        {labelText}
        {field.required && <span className="text-error">*</span>}
      </legend>
      <SelectInput
        path={path}
        name="defaultCountry"
        options={options}
        value={value ?? ''}
        onChange={(next) => {
          const match = currencies.find((c) => c.country === next?.value) ?? null
          setValue(next?.value ?? '')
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
