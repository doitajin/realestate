import enCollections from './collections.en.json'
import arCollections from './collections.ar.json'
import enMessages from './messages.en.json'
import arMessages from './messages.ar.json'

export { enCollections, arCollections, enMessages, arMessages }

type CollectionLabels = {
  labels: {
    singular: string | ((args: { i18n: any; t: any }) => string)
    plural: string | ((args: { i18n: any; t: any }) => string)
  }
  group: { en: string; ar: string }
  fields: Record<string, { en: string; ar: string }>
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
        labels: {
          singular: {
            en: en[`collections.${slug}.labels.singular`],
            ar: ar[`collections.${slug}.labels.singular`],
          },
          plural: {
            en: en[`collections.${slug}.labels.plural`],
            ar: ar[`collections.${slug}.labels.plural`],
          },
        },
        group: { en: '', ar: '' },
        fields: {},
      }
    }

    const enVal = en[key]
    const arVal = ar[key] ?? enVal

    if (path === 'group') {
      result[slug].group = { en: enVal, ar: arVal }
    } else if (path.startsWith('fields.')) {
      const fieldKey = path.slice(7)
      result[slug].fields[fieldKey] = { en: enVal, ar: arVal }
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
    }
    current = current[part]
  }

  current[parts[parts.length - 1]] = value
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
