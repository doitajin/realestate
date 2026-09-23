import en from '../../../messages/en.json'
import type { ValidationT } from '@/lib/validation'

/**
 * An English `ValidationT` for tests.
 *
 * Production has **no** English default: `t` is a required parameter and the copy
 * lives only in `messages/{en,ar}.json`, so a call site that forgets a translation
 * fails to compile rather than rendering English on `/ar`. Tests are different —
 * they assert on literal English output, and importing the catalogue costs
 * nothing here (there is no client bundle to bloat).
 *
 * Reading `messages/en.json` directly also deletes a whole class of drift: the
 * old generated `src/i18n/validation.en.json` slice needed a dedicated test to
 * police that it still matched the catalogue. There is now nothing to drift from.
 */

type Tree = Record<string, unknown>

/** Keys are relative to the `validation` namespace, as `useTranslations('validation')` gives them. */
const NAMESPACE = (en as unknown as Tree).validation

const lookup = (key: string): string | undefined =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined),
      NAMESPACE,
    ) as string | undefined

/** `{name}` substitution — the same placeholder syntax the catalogue uses. */
const interpolate = (template: string, values?: Record<string, string | number>): string =>
  values
    ? template.replace(/\{(\w+)\}/g, (whole, name) =>
        values[name] === undefined ? whole : String(values[name]),
      )
    : template

/** Unresolved keys are echoed verbatim, mirroring next-intl. */
export const enValidation: ValidationT = (key, values) =>
  interpolate(lookup(key) ?? key, values)
