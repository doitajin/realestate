import type { Locale, LocalizedText } from './types'

export function pick(text: LocalizedText | string | undefined | null, locale: Locale): string {
  if (!text) return ''
  if (typeof text === 'string') return text
  return text[locale] || text.en || text.ar || ''
}

export function formatOMR(
  amount: number,
  locale: Locale = 'en',
  pricePeriod: 'total' | 'monthly' | 'yearly' = 'total',
): string {
  const formattedNumber = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(amount)

  const currencyLabel = locale === 'ar' ? 'ر.ع.' : 'OMR'
  const base = locale === 'ar' ? `${formattedNumber} ${currencyLabel}` : `${currencyLabel} ${formattedNumber}`

  if (pricePeriod === 'monthly') {
    return locale === 'ar' ? `${base} / شهر` : `${base} / month`
  }
  if (pricePeriod === 'yearly') {
    return locale === 'ar' ? `${base} / سنة` : `${base} / year`
  }
  return base
}

export function formatCompactOMR(amount: number, locale: Locale = 'en'): string {
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
    maximumFractionDigits: 0,
  }).format(amount)
  return locale === 'ar' ? `${formatted} ر.ع.` : `OMR ${formatted}`
}

export function formatArea(sqm: number, locale: Locale = 'en'): string {
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM').format(sqm)
  return locale === 'ar' ? `${formatted} م²` : `${formatted} sqm`
}

export function formatDate(iso: string, locale: Locale = 'en'): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-OM' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function mediaUrl(filename: string): string {
  if (filename.startsWith('/')) return filename
  return `/api/media/file/${encodeURIComponent(filename)}`
}
