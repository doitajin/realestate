import enCollections from './collections.en.json'
import arCollections from './collections.ar.json'
import enMessages from './messages.en.json'
import arMessages from './messages.ar.json'

export { enCollections, arCollections, enMessages, arMessages }

type CollectionLabels = {
  labels: { singular: { en: string; ar: string }; plural: { en: string; ar: string } }
  group: { en: string; ar: string }
  fields: Record<string, { en: string; ar: string }>
  descriptions: Record<string, { en: string; ar: string }>
  options: Record<string, Record<string, { en: string; ar: string }>>
  tabs: Record<string, { en: string; ar: string }>
}

function unflattenCollections(
  en: Record<string, string>,
  ar: Record<string, string>,
): Record<string, CollectionLabels> {
  const result: Record<string, CollectionLabels> = {}

  for (const key of Object.keys(en)) {
    const match = key.match(/^collections\.([^.]+)\.(.+)$/)
    if (!match) continue

    const [, slug, path] = match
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

    const enVal = en[key]
    const arVal = ar[key] ?? enVal

    if (path === 'labels.singular') {
      result[slug].labels.singular = { en: enVal, ar: arVal }
    } else if (path === 'labels.plural') {
      result[slug].labels.plural = { en: enVal, ar: arVal }
    } else if (path === 'group') {
      result[slug].group = { en: enVal, ar: arVal }
    } else if (path.startsWith('descriptions.')) {
      result[slug].descriptions[path.slice(13)] = { en: enVal, ar: arVal }
    } else if (path.startsWith('tabs.')) {
      result[slug].tabs[path.slice(5)] = { en: enVal, ar: arVal }
    } else if (path.startsWith('fields.')) {
      const sub = path.slice(7)
      const opt = sub.match(/^(.*)\.options\.(.*)$/)
      if (opt) {
        if (!result[slug].options[opt[1]]) result[slug].options[opt[1]] = {}
        result[slug].options[opt[1]][opt[2]] = { en: enVal, ar: arVal }
      } else {
        result[slug].fields[sub] = { en: enVal, ar: arVal }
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
