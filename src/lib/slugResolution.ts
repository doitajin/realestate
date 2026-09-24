import { permanentRedirect } from 'next/navigation'
import type { Payload, Where } from 'payload'

/**
 * Normalize a dynamic-route `slug` param that arrived percent-encoded.
 *
 * Next.js hands `params.slug` to `generateMetadata` already percent-decoded, but
 * on Next 16.3.4 the page *body* can receive the same segment still
 * percent-encoded for non-ASCII segments (e.g. an Arabic slug surfaces as
 * `%D8%B4%D9%82%D9%87-…` instead of `شقه-فاخره-…`). The encoded value then
 * misses the localized-slug lookup in the body and the page 404s intermittently,
 * even though metadata (which got the decoded value) is correct.
 *
 * `decodeURIComponent` is a no-op for a slug that is already decoded, and the
 * try/catch keeps a stray `%` from throwing, so decoding both paths is safe and
 * makes them consistent regardless of which form `params` delivers.
 */
export function decodeSlug(slug: string): string {
  if (!slug) return slug
  try {
    return decodeURIComponent(slug)
  } catch {
    return slug
  }
}

/**
 * Where a public detail page should send a visitor whose slug belongs to a
 * *different* locale.
 *
 * ── Why this exists ────────────────────────────────────────────────────────
 * `slug` is localized on the four URL-addressed collections. Payload does **not**
 * apply `fallbackLocale` to queries — `getTableColumnFromPath` pins
 * `eq(<locales table>._locale, locale)` onto every localized path, and
 * `collections/operations/find` passes `fallbackLocale` only to `afterRead`. So a
 * `where: { slug: { equals } }` in locale `ar` matches `ar` rows and nothing else,
 * and `fallbackLocale: 'en'` changes none of it.
 *
 * Consequence: before this, `/ar/properties/<english-slug>` was a working URL —
 * the Arabic page simply served the English slug. The moment each locale got its
 * own slug, that URL stopped matching anything, and a plain 404 would have
 * retired a live, indexed URL in every language.
 *
 * ── The three outcomes ─────────────────────────────────────────────────────
 * `null`            the slug is unknown in every locale — a genuine 404.
 * `{ redirect }`    the slug is another locale's, and this locale has its own —
 *                   send the visitor to it (one URL per language).
 * `{ serve }`       the document is real but has **no** slug for this locale
 *                   (Arabic content never written, so the hook never generated
 *                   one). There is no canonical URL to redirect to, so the page
 *                   must render from the locale that does have one rather than
 *                   404 — which is exactly what it did before slugs were
 *                   localized.
 *
 * Returning `{ serve }` rather than 404-ing matters: every *other* localized
 * field falls back on read, so 404-ing on an untranslated slug alone would make
 * the one field that has no fallback decide the whole page's fate.
 *
 * Only called on the miss path, so it costs nothing on a normal page view.
 *
 * ── Why every other locale, not just the fallback ──────────────────────────
 * The first version only ever consulted `fallbackLocale`, and returned early
 * when the requested locale *was* the fallback. That is wrong for the common
 * case: `LocaleSwitcher` swaps the locale prefix and keeps the path, so
 * switching language on `/ar/properties/شقه-فاخره` asks for
 * `/en/properties/شقه-فاخره` — an `ar` slug under `en`. With that early return
 * it was a not-found page. The question is "which locale owns this slug?", and
 * the answer is not always the fallback.
 */
export type CrossLocaleSlug =
  | { kind: 'redirect'; slug: string; sourceLocale: string }
  | { kind: 'serve'; sourceLocale: string }

/** Every configured locale code, or `[]` when localization is off. */
function localeCodes(payload: Payload): string[] {
  const localization = (payload.config as { localization?: unknown }).localization
  if (!localization || typeof localization !== 'object') return []
  const locales = (localization as { locales?: unknown }).locales
  if (!Array.isArray(locales)) return []
  return locales
    .map((l) => (typeof l === 'string' ? l : (l as { code?: string })?.code))
    .filter((c): c is string => typeof c === 'string' && c.length > 0)
}

export async function crossLocaleSlugTarget(opts: {
  payload: Payload
  collection: string
  slug: string
  locale: string
  fallbackLocale: string
  /**
   * The same visibility clauses the page's own lookup uses, so a draft document
   * cannot be reached through the fallback that is hidden in its own locale.
   */
  where?: Where[]
}): Promise<CrossLocaleSlug | null> {
  const { payload, collection, slug, locale, fallbackLocale, where = [] } = opts

  // Search every locale except the one that just missed. The fallback goes
  // first so the common case costs a single query and the order is stable.
  const others = localeCodes(payload).filter((code) => code !== locale)
  const candidates = [
    ...(others.includes(fallbackLocale) ? [fallbackLocale] : []),
    ...others.filter((code) => code !== fallbackLocale),
  ]

  for (const candidate of candidates) {
    const { docs } = await payload.find({
      collection: collection as never,
      where: { and: [{ slug: { equals: slug } }, ...where] },
      limit: 1,
      depth: 0,
      locale: candidate as never,
    })

    const found = docs[0] as { id: string | number } | undefined
    if (!found) continue

    // What *should* this URL be in the requested locale? Read by id so the
    // answer is the canonical slug for this locale rather than the found one's.
    const doc = (await payload.findByID({
      collection: collection as never,
      id: found.id,
      depth: 0,
      locale: locale as never,
      // Read fallback OFF for this one field: with it on, a missing `ar` slug
      // would come back as the English slug and look like "no redirect needed",
      // which would 404 the page instead of serving it.
      fallbackLocale: false as never,
    })) as { slug?: string | null }

    const canonical = doc?.slug?.trim()
    // No slug for this locale, or the same slug in both: there is nothing to
    // redirect to, so serve from the locale that has one.
    if (!canonical || canonical === slug) return { kind: 'serve', sourceLocale: candidate }

    return { kind: 'redirect', slug: canonical, sourceLocale: candidate }
  }

  return null
}

/**
 * The whole fallback decision, in one call, for a public `[slug]` page.
 *
 * Each page already has a cached lookup for its own collection; this wraps it so
 * the page body stays a single expression and the redirect/serve rules live in
 * one place instead of being re-derived four times.
 *
 * `fetchDetail` is the page's own lookup (it must be the cached one, so the
 * normal path is unchanged), and `href` builds the canonical link — passed in
 * because each route has a different prefix.
 *
 * On the happy path this costs one extra function call and nothing else: the
 * cross-locale queries only run when the slug was not found in its own locale.
 *
 * ── Why it returns `canonicalSlug` as well as the document ─────────────────
 * `generateMetadata` must call this with `redirect: false`. Next streams the
 * response, so by the time the page body calls `permanentRedirect` the status is
 * already committed as 200 and the redirect can only be client-side. Redirecting
 * from `generateMetadata` instead is no better — it aborts metadata generation,
 * so the response carries an **empty `<title>`** and no canonical, which is a
 * soft 404 as far as a crawler is concerned.
 *
 * So: `generateMetadata` resolves without redirecting and uses `canonicalSlug` to
 * point `<link rel="canonical">` at the right URL, and the page body performs the
 * redirect for the visitor. The response then has correct metadata *and* the
 * navigation still lands on the canonical URL.
 */
export async function resolveSlugWithFallback<T>(opts: {
  payload: Payload
  collection: string
  slug: string
  locale: string
  fallbackLocale: string
  where?: Where[]
  fetchDetail: (slug: string, locale: string) => Promise<T | null>
  href: (slug: string, locale: string) => string
  /** `false` resolves a cross-locale slug without redirecting. Default `true`. */
  redirect?: boolean
}): Promise<{ doc: T | null; canonicalSlug: string | null }> {
  const {
    payload,
    collection,
    slug,
    locale,
    fallbackLocale,
    where,
    fetchDetail,
    href,
    redirect = true,
  } = opts

  const direct = await fetchDetail(slug, locale)
  if (direct) return { doc: direct, canonicalSlug: null }

  const alt = await crossLocaleSlugTarget({ payload, collection, slug, locale, fallbackLocale, where })
  if (!alt) return { doc: null, canonicalSlug: null }

  // The URL belonged to another language.
  if (alt.kind === 'redirect') {
    // `permanentRedirect` (308) rather than a temporary one: this URL is not
    // coming back, so the old address should hand its ranking to the new one.
    // It throws, so nothing may run after it — which is why the metadata fetch
    // below only ever runs on the `redirect: false` path.
    if (redirect) permanentRedirect(href(alt.slug, locale))

    // Serve *this* locale's document, not the other locale's. `alt.slug` is
    // this locale's own slug (that is what made it a redirect), so this is a
    // real hit — and it keeps `<title>` in the same language as the canonical
    // the response advertises. Reading the other locale's document here instead
    // would emit an English title next to an Arabic canonical, or vice versa.
    const localized = await fetchDetail(alt.slug, locale)
    if (localized) return { doc: localized, canonicalSlug: alt.slug }

    // The slug exists but this locale's lookup still missed — e.g. the document
    // stopped being published between the two reads. Fall back to the document
    // the cross-locale query already found rather than 404-ing a redirect.
    return { doc: await fetchDetail(slug, alt.sourceLocale), canonicalSlug: alt.slug }
  }

  return { doc: await fetchDetail(slug, alt.sourceLocale), canonicalSlug: null }
}
