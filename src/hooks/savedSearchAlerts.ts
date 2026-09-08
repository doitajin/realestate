import type { PayloadRequest } from 'payload'
import { notifyUser } from '@/lib/notify'
import {
  localizedValue,
  propertyMatchesSavedSearch,
  savedSearchToQuery,
  type SavedSearchLike,
} from '@/lib/savedSearch'

/**
 * When a property is (re)published, notify every customer with an enabled alert
 * whose saved-search criteria match it. Runs after the property is saved and is
 * fully wrapped so it can never break the primary save.
 */
export async function notifySavedSearchMatches(args: {
  doc: any
  previousDoc?: any
  req: PayloadRequest
  operation: 'create' | 'update'
}): Promise<any> {
  const { doc, previousDoc, req, operation } = args
  try {
    if (doc.status !== 'published') return doc
    // Only alert on a transition into "published" (new publish or unarchive),
    // never on every routine edit of an already-live listing.
    if (operation === 'update' && previousDoc?.status === 'published') return doc

    const searches = await req.payload
      .find({
        collection: 'saved-searches',
        where: { alertsEnabled: { equals: true } },
        limit: 1000,
        depth: 0,
        locale: 'all',
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] as any[] }))

    if (!searches.docs.length) return doc

    const property = {
      purpose: doc.purpose,
      location: doc.location?.id,
      propertyType: doc.propertyType?.id,
      price: doc.price,
      bedrooms: doc.bedrooms,
      bathrooms: doc.bathrooms,
      area: doc.area,
      furnishing: doc.furnishing,
    }

    for (const raw of searches.docs) {
      const s = raw as SavedSearchLike
      if (!propertyMatchesSavedSearch(property, s)) continue

      const customerId = typeof s.customer === 'object' ? (s.customer as any)?.id : s.customer
      if (customerId == null) continue

      const name = localizedValue(s.name) || 'your saved search'
      const qs = new URLSearchParams(savedSearchToQuery(s)).toString()
      const link = `/en/properties/search${qs ? `?${qs}` : ''}`

      await notifyUser({
        payload: req.payload,
        userId: Number(customerId),
        type: 'property',
        title: `New match for “${name}”`,
        message: {
          en: `A new ${property.purpose ?? ''} property matching “${name}” is now available.`,
          ar: `توفر الآن عقار ${property.purpose ?? ''} يطابق “${name}”.`,
        },
        link,
        templateKey: 'saved_search_match',
        templateData: {
          searchName: name,
          purpose: property.purpose ?? '',
          propertyTitle: localizedValue(doc.title) ?? '',
        },
      })
    }
  } catch {
    // Alert delivery must never break the property save.
  }
  return doc
}
