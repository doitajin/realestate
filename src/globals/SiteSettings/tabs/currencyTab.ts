import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { currencies } from '@/data/currencies'

// `currencies` is a per-country list, so the same code / name / symbol recurs
// many times (e.g. `EUR` and "Euro" for ~40 countries). Postgres ENUMs reject
// duplicate labels, which made every schema push fail. De-duplicate each option
// list by the value that actually gets stored.
const dedupe = <T,>(arr: T[], key: (t: T) => string): T[] =>
  Array.from(new Map(arr.map((x) => [key(x), x])).values())

export const currencyTab: Tab = {
  label: labels['site-settings'].tabs['currency'],
  fields: [
    {
      name: 'currency',
      type: 'group',
      label: labels['site-settings'].fields['currency'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'currency.global-platform-currency-property-prices'
          ],
      },
      fields: [
        {
          name: 'defaultCurrencyCode',
          type: 'select',
          defaultValue: 'OMR',
          required: true,
          label: labels['site-settings'].fields['currency.defaultCurrencyCode'],
          options: dedupe(currencies, (c) => c.code).map((c) => ({
            label: `${c.code} — ${c.name}`,
            value: c.code,
          })),
        },
        {
          name: 'defaultCountry',
          type: 'select',
          defaultValue: 'Oman',
          label: labels['site-settings'].fields['currency.defaultCountry'],
          admin: {
            description:
              labels['site-settings'].descriptions[
                'currency.defaultCountry.the-default-country-for-the-platform-currency'
              ] ?? '',
            components: {
              Field: '@/components/admin/CurrencyCountrySelect#default',
            },
          },
          options: dedupe(currencies, (c) => c.country).map((c) => ({
            label: c.country,
            value: c.country,
          })),
        },
        {
          name: 'defaultCurrencyName',
          type: 'select',
          defaultValue: 'Omani Rial',
          label: labels['site-settings'].fields['currency.defaultCurrencyName'],
          options: dedupe(currencies, (c) => c.name).map((c) => ({
            label: c.name,
            value: c.name,
          })),
        },
        {
          name: 'defaultCurrencySymbol',
          type: 'select',
          defaultValue: 'ر.ع.',
          label: labels['site-settings'].fields['currency.defaultCurrencySymbol'],
          options: dedupe(currencies, (c) => c.symbol).map((c) => ({
            label: `${c.symbol} — ${c.code}`,
            value: c.symbol,
          })),
        },
        {
          name: 'currencyPosition',
          type: 'select',
          label: labels['site-settings'].fields['currency.currencyPosition'],
          options: [
            {
              label: labels['site-settings'].options['currency.currencyPosition']['0'],
              value: 'before',
            },
            {
              label: labels['site-settings'].options['currency.currencyPosition']['1'],
              value: 'after',
            },
          ],
          defaultValue: 'before',
        },
        {
          name: 'currencyDecimalPlaces',
          type: 'number',
          defaultValue: 3,
          min: 0,
          max: 6,
          label: labels['site-settings'].fields['currency.currencyDecimalPlaces'],
        },
        {
          name: 'currencyThousandSeparator',
          type: 'text',
          defaultValue: ',',
          label: labels['site-settings'].fields['currency.currencyThousandSeparator'],
        },
        {
          name: 'currencyDecimalSeparator',
          type: 'text',
          defaultValue: '.',
          label: labels['site-settings'].fields['currency.currencyDecimalSeparator'],
        },
      ],
    },
  ],
}
