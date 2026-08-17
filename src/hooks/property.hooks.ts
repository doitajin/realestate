import { slugify, generateReference } from '@/lib/format'

export const generatePropertySlug = async ({ data, originalDoc }: any) => {
  if (!data.slug && data.title) {
    const base = typeof data.title === 'string' ? data.title : (data.title as any)?.en
    if (base) data.slug = slugify(base)
  }
  return data
}

export const setPropertyReferenceAndDates = async ({ data, originalDoc, req }: any) => {
  if (!originalDoc?.reference && !data.reference) {
    const { totalDocs } = await req.payload.count({
      collection: 'properties',
    })
    data.reference = generateReference('PROP', (totalDocs || 0) + 1)
  }

  if (data.status === 'published' && !data.publishedAt && originalDoc?.status !== 'published') {
    data.publishedAt = new Date().toISOString()
  }

  return data
}
