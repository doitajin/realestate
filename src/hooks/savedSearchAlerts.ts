import type { PayloadRequest } from 'payload'
import { notifyUser } from '@/lib/notify'
import { tBothLocalized } from '@/i18n'
import {
  localizedValue,
  localizedValueFor,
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

      // The searches were read with `locale: 'all'`, so `name` holds both sides
      // as authored. Keep them apart and interpolate each into its own sentence:
      // collapsing to one language here is what used to print an English search
      // name inside the Arabic copy.
      //
      // A search named in only one language falls back the way the rest of the
      // site does — `fallbackLocale: 'en'` in payload.config.ts — rather than to
      // generic copy, because the name is the customer's own label for their
      // search. Only a search with no name at all gets the generic phrase.
      const authoredEn = localizedValueFor(s.name, 'en')
      const authoredAr = localizedValueFor(s.name, 'ar')
      const nameEn = authoredEn || 'your saved search'
      const nameAr = authoredAr || authoredEn || 'بحثك المحفوظ'

      // A locale-less path: `notifyUser()` prefixes it with the recipient's own
      // locale, since `link` is a single field and cannot carry both. Hardcoding
      // `/en` here used to drop Arabic readers on the English listing page.
      const qs = new URLSearchParams(savedSearchToQuery(s)).toString()
      const link = `/properties/search${qs ? `?${qs}` : ''}`

      const authoredTitleEn = localizedValueFor(doc.title, 'en') ?? localizedValue(doc.title) ?? ''
      const authoredTitleAr = localizedValueFor(doc.title, 'ar') ?? authoredTitleEn
      const purposeEn = property.purpose === 'rent' ? 'rent' : 'sale'
      const purposeAr = property.purpose === 'rent' ? 'إيجار' : 'بيع'

      await notifyUser({
        payload: req.payload,
        req,
        userId: Number(customerId),
        type: 'property',
        title: tBothLocalized('notification.savedSearchMatchTitle', {
          en: { name: nameEn },
          ar: { name: nameAr },
        }),
        message: tBothLocalized('notification.savedSearchMatchBody', {
          en: { name: nameEn },
          ar: { name: nameAr },
        }),
        link,
        templateKey: 'saved_search_match',
        templateData: {
          searchName: { en: nameEn, ar: nameAr },
          purpose: { en: purposeEn, ar: purposeAr },
          propertyTitle: { en: authoredTitleEn, ar: authoredTitleAr },
        },
      })
    }
  } catch {
    // Alert delivery must never break the property save.
  }
  return doc
}
