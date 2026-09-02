import en from './collection-labels.en.json'
import ar from './collection-labels.ar.json'

type CollectionMeta = {
  labels: { singular: string; plural: string }
  group: string
  fields: Record<string, string>
}

function merge(enMap: CollectionMeta, arMap: CollectionMeta): {
  labels: { singular: { en: string; ar: string }; plural: { en: string; ar: string } }
  group: { en: string; ar: string }
  fields: Record<string, { en: string; ar: string }>
} {
  return {
    labels: {
      singular: { en: enMap.labels.singular, ar: arMap.labels.singular },
      plural: { en: enMap.labels.plural, ar: arMap.labels.plural },
    },
    group: { en: enMap.group, ar: arMap.group },
    fields: Object.fromEntries(
      Object.keys(enMap.fields).map((k) => [k, { en: enMap.fields[k], ar: arMap.fields[k] ?? enMap.fields[k] }]),
    ),
  }
}

export const collections: Record<string, ReturnType<typeof merge>> = Object.fromEntries(
  (Object.keys(en) as (keyof typeof en)[]).map((slug) => [slug, merge(en[slug] as CollectionMeta, ar[slug] as CollectionMeta)]),
)
