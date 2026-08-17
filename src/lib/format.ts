/**
 * Generate a stable, human-readable reference number.
 * Stored separately from the UUID primary key. Generated server-side only.
 */
export function generateReference(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(6, '0')}`
}

/**
 * Normalize a string into a URL-safe slug.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 280)
}

/**
 * Locale-aware currency formatting (OMR).
 */
export function formatPrice(amount: number, currency = 'OMR', locale = 'en'): string {
  try {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${amount.toLocaleString()} ${currency}`
  }
}
