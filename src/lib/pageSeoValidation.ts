import type { Validate } from 'payload'

import { pickLocalized } from '@/i18n/localized'

/**
 * Validation copy for the site-settings `pageSeo` array.
 *
 * These are **server-side** `Validate` messages, so they must carry both
 * languages and are resolved through `pickLocalized()` in the locale of the
 * current request — the same treatment as `UPLOAD_MESSAGES` in
 * `@/lib/uploadConstraints`.
 *
 * They deliberately do **not** live in `src/i18n/collections.{en,ar}.json`:
 * `applyCatalogLabels()` in `payload.config.ts` only ever applies catalogue
 * entries to `field.label` and `admin.description`, so a validate message has
 * nowhere to be read from there. Nor may they sit inline in the global's config
 * — `verify-collection-labels.ts` PART D rejects inline `{en, ar}` literals in
 * config source, which is what keeps label copy in the catalogue.
 */
const PAGE_SEO_MESSAGES = {
  duplicateKey: {
    en: 'Duplicate page key "{key}". Each page may only have one SEO override.',
    ar: 'مفتاح الصفحة "{key}" مكرر. يُسمح بتجاوز SEO واحد فقط لكل صفحة.',
  },
} as const

/**
 * Rejects a `pageSeo` row whose `key` repeats an earlier row's. The admin
 * `select` permits picking the same page twice, which would leave two
 * competing overrides for one route and make the resolved metadata
 * non-deterministic.
 */
export const validateUniquePageSeoKeys: Validate = (value, { req }) => {
  const rows = Array.isArray(value) ? (value as Array<{ key?: string }>) : []
  const seen = new Set<string>()

  for (const row of rows) {
    const key = row?.key
    if (!key) continue
    if (seen.has(key)) {
      return pickLocalized(PAGE_SEO_MESSAGES.duplicateKey, req?.locale ?? 'en').replace('{key}', key)
    }
    seen.add(key)
  }

  return true
}
