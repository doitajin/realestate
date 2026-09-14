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

export const payloadI18n: Record<'en' | 'ar', Record<string, string>> = {
  en: { ...enCollections, ...enMessages },
  ar: { ...arCollections, ...arMessages },
}

export function buildNestedAdminTranslations(
  flat: Record<string, string>,
): Record<string, any> {
  const nested: Record<string, any> = {}

  for (const key of Object.keys(flat)) {
    const match = key.match(/^collections\.([^.]+)\.(.+)$/)
    if (!match) continue

    const [, slug, path] = match
    if (!nested.collections) {
      nested.collections = {}
    }
    if (!nested.collections[slug]) {
      nested.collections[slug] = {}
    }

    setNestedValue(nested.collections[slug], path, flat[key])
  }

  return nested
}

function setNestedValue(obj: Record<string, any>, path: string, value: string): void {
  const parts = path.split('.')
  let current = obj

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (!(part in current)) {
      current[part] = {}
    } else if (typeof current[part] !== 'object' || current[part] === null) {
      // Leaf/group label already occupies this path (e.g. fields.theme alongside
      // fields.theme.primary): children win so deep lookups keep working.
      current[part] = {}
    }
    current = current[part]
  }

  const leaf = parts[parts.length - 1]
  // Never overwrite an existing subtree with a leaf (e.g. group label arriving
  // after its fields).
  if (typeof current[leaf] === 'object' && current[leaf] !== null) return
  current[leaf] = value
}

export const payloadAdminTranslations = {
  en: {
    ...buildNestedAdminTranslations(enCollections),
    ...enMessages,
  },
  ar: {
    ...buildNestedAdminTranslations(arCollections),
    ...arMessages,
  },
}

export function t(key: string, lang: 'en' | 'ar' = 'en'): string {
  return payloadI18n[lang][key] ?? key
}

export function tReplace(str: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, 'g'), v),
    str,
  )
}
