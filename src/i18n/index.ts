import enCollections from './collections.en.json' with { type: 'json' }
import arCollections from './collections.ar.json' with { type: 'json' }
import enMessages from './messages.en.json' with { type: 'json' }
import arMessages from './messages.ar.json' with { type: 'json' }

export { enCollections, arCollections, enMessages, arMessages }

type Localized = { en: string; ar: string }

type CollectionLabels = {
  labels: { singular: Localized; plural: Localized }
  group: Localized
  fields: Record<string, Localized>
  descriptions: Record<string, Localized>
  options: Record<string, Record<string, Localized>>
  tabs: Record<string, Localized>
}

/**
 * Flattened keys use the shape
 *   collections.<slug>.fields.<fieldPath>
 *   collections.<slug>.descriptions.<fieldPath>
 *   collections.<slug>.options.<fieldPath>.<optionValue>
 *   collections.<slug>.tabs.<tabKey>
 *   collections.<slug>.labels.<singular|plural> | group
 *
 * `<fieldPath>` may itself contain dots for fields nested in arrays
 * (e.g. `floorPlans.startingPrice`).
 */
function unflattenCollections(
  en: Record<string, string>,
  ar: Record<string, string>,
): Record<string, CollectionLabels> {
  const result: Record<string, CollectionLabels> = {}

  /**
   * Split a `<fieldPath>.<optionValue>` remainder on the LAST dot so nested
   * array field paths (e.g. `milestones.status`) stay intact.
   */
  const setOption = (entry: CollectionLabels, rest: string, value: Localized) => {
    const cut = rest.lastIndexOf('.')
    if (cut === -1) return
    const fieldPath = rest.slice(0, cut)
    const optionValue = rest.slice(cut + 1)
    if (!entry.options[fieldPath]) entry.options[fieldPath] = {}
    entry.options[fieldPath][optionValue] = value
  }

  const bucket = (slug: string): CollectionLabels => {
    if (!result[slug]) {
      result[slug] = {
        labels: { singular: { en: '', ar: '' }, plural: { en: '', ar: '' } },
        group: { en: '', ar: '' },
        fields: {},
        descriptions: {},
        options: {},
        tabs: {},
      }
    }
    return result[slug]
  }

  for (const key of Object.keys(en)) {
    const match = key.match(/^collections\.([^.]+)\.(.+)$/)
    if (!match) continue

    const [, slug, path] = match
    const enVal = en[key]
    const arVal = ar[key] ?? enVal
    const value: Localized = { en: enVal, ar: arVal }
    const entry = bucket(slug)

    if (path === 'labels.singular') {
      entry.labels.singular = value
    } else if (path === 'labels.plural') {
      entry.labels.plural = value
    } else if (path === 'group') {
      entry.group = value
    } else if (path.startsWith('tabs.')) {
      entry.tabs[path.slice(5)] = value
    } else if (path.startsWith('descriptions.')) {
      entry.descriptions[path.slice('descriptions.'.length)] = value
    } else if (path.startsWith('options.')) {
      // Canonical options shape: options.<fieldPath>.<optionValue>
      const rest = path.slice('options.'.length)
      setOption(entry, rest, value)
    } else if (path.startsWith('fields.')) {
      const rest = path.slice('fields.'.length)
      // Legacy shape kept for older catalogues that nested options under their
      // owning field: fields.<field>.options.<optionValue>
      const optIdx = rest.indexOf('.options.')
      if (optIdx !== -1) {
        const fieldPath = rest.slice(0, optIdx)
        const optionValue = rest.slice(optIdx + '.options.'.length)
        if (!entry.options[fieldPath]) entry.options[fieldPath] = {}
        entry.options[fieldPath][optionValue] = value
      } else {
        entry.fields[rest] = value
      }
    }
  }

  return result
}

export const collections = unflattenCollections(enCollections, arCollections)

/**
 * Flat dotted-key lookup used by `t()` below. Note this is the **only** admin
 * translation surface that is actually consumed: `payload.config.ts` feeds the
 * flat `enCollections` / `arCollections` straight into
 * `i18n.supportedLanguages.<lang>.translations`, and Payload's `t()` splits a key
 * on `:` then does a literal flat lookup — which is why these dotted keys resolve.
 *
 * A nested rebuild of the same catalogue (`payloadAdminTranslations` +
 * `buildNestedAdminTranslations` + `setNestedValue`) used to live here. It was
 * removed as dead code: nothing imported it, and nesting is the wrong shape for
 * Payload's lookup anyway.
 */
export const payloadI18n: Record<'en' | 'ar', Record<string, string>> = {
  en: { ...enCollections, ...enMessages },
  ar: { ...arCollections, ...arMessages },
}

export function t(key: string, lang: 'en' | 'ar' = 'en'): string {
  return payloadI18n[lang][key] ?? key
}

/**
 * Both locales for one key, in the `{ en, ar }` shape `notifyUser()` wants.
 *
 * Notification copy is stored per-locale (see `lib/notify.ts`) rather than
 * pre-picked from the recipient's `preferredLanguage`, so a reader switching
 * languages sees their own translation instead of a frozen one.
 */
export function tBoth(key: string, vars: Record<string, string> = {}): { en: string; ar: string } {
  return {
    en: tReplace(t(key, 'en'), vars),
    ar: tReplace(t(key, 'ar'), vars),
  }
}

/**
 * Both locales for one key, with **per-locale** placeholder values.
 *
 * `tBoth` interpolates a single map into both languages, which is wrong whenever
 * a placeholder is itself localized copy. A saved search the customer named in
 * Arabic would otherwise be pasted into the Arabic sentence in English — the
 * same "one language leaking into the other" defect as writing a single string
 * into a localized field, just one level down.
 *
 * Omitted locales interpolate nothing, leaving the `{{token}}` visible; that is
 * a deliberate loud failure rather than a silent cross-language substitution.
 */
export function tBothLocalized(
  key: string,
  vars: { en?: Record<string, string>; ar?: Record<string, string> },
): { en: string; ar: string } {
  return {
    en: tReplace(t(key, 'en'), vars.en ?? {}),
    ar: tReplace(t(key, 'ar'), vars.ar ?? {}),
  }
}

export function tReplace(str: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, 'g'), v),
    str,
  )
}
