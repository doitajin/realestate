import { describe, expect, it, vi } from 'vitest'
import { crossLocaleSlugTarget, resolveSlugWithFallback } from '@/lib/slugResolution'

/**
 * `slug` is localized and Payload does not apply `fallbackLocale` to *queries*,
 * so the English slug that `/ar/...` used to serve now matches nothing in `ar`.
 * These pin the three outcomes that keep those live URLs alive: redirect when
 * this locale has its own slug, serve when it has none, and 404 only when the
 * slug is genuinely unknown.
 *
 * `next/navigation` is mocked because `permanentRedirect` throws a control-flow
 * error inside a real Next render, which is not what is under test here.
 */
const permanentRedirect = vi.fn()
vi.mock('next/navigation', () => ({
  permanentRedirect: (href: string) => permanentRedirect(href),
}))

type FindArgs = { where?: unknown; locale?: string; collection?: string }
type ByIdArgs = { id: unknown; locale?: string; fallbackLocale?: unknown }

function makePayload(opts: { findDocs?: Array<{ id: number }>; byId?: unknown }) {
  const find = vi.fn(async (_args: FindArgs) => ({ docs: opts.findDocs ?? [] }))
  const findByID = vi.fn(async (_args: ByIdArgs) => opts.byId)
  return {
    find,
    findByID,
    // The candidate locale list is derived from the config, not hardcoded.
    config: { localization: { locales: [{ code: 'en' }, { code: 'ar' }], defaultLocale: 'en', fallbackLocale: 'en' } },
  } as any
}

describe('crossLocaleSlugTarget', () => {
  it('looks in the OTHER locale when the requested locale IS the fallback', async () => {
    // The bug this replaced: an early `locale === fallbackLocale → null` return.
    // `LocaleSwitcher` swaps the prefix and keeps the path, so switching to `en`
    // on `/ar/properties/<ar-slug>` asks for `/en/properties/<ar-slug>` — and
    // that used to be a not-found page.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'luxury-villa' } })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'فيلا-فاخره',
      locale: 'en',
      fallbackLocale: 'en',
    })
    expect(out).toEqual({ kind: 'redirect', slug: 'luxury-villa', sourceLocale: 'ar' })
    // Searched `ar` — not the requested `en`, and not the fallback `en`.
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({ locale: 'ar' }))
  })

  it('never queries the locale that just missed', async () => {
    const payload = makePayload({ findDocs: [] })
    await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'nope',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(payload.find).not.toHaveBeenCalledWith(expect.objectContaining({ locale: 'ar' }))
  })

  it('returns null when the slug is unknown in every locale', async () => {
    const payload = makePayload({ findDocs: [] })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'nope',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toBeNull()
  })

  it('returns null when localization is not configured', async () => {
    const payload = makePayload({ findDocs: [{ id: 1 }] })
    payload.config = {}
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toBeNull()
    expect(payload.find).not.toHaveBeenCalled()
  })

  it('redirects to this locale slug when the document has its own', async () => {
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'luxury-villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toEqual({ kind: 'redirect', slug: 'فيلا-فاخره', sourceLocale: 'en' })
  })

  it('serves from the fallback locale when this locale has no slug', async () => {
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: null } })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'luxury-villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toEqual({ kind: 'serve', sourceLocale: 'en' })
  })

  it('treats a blank slug as absent rather than redirecting to nothing', async () => {
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: '   ' } })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'luxury-villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toEqual({ kind: 'serve', sourceLocale: 'en' })
  })

  it('serves rather than redirecting when the slug is identical in both locales', async () => {
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'luxury-villa' } })
    const out = await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'luxury-villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(out).toEqual({ kind: 'serve', sourceLocale: 'en' })
  })

  it('reads the canonical slug with fallback DISABLED', async () => {
    // With fallback on, a missing `ar` slug comes back as the English slug and
    // looks like "nothing to do" — which would 404 the page instead of serving
    // it. This is the one detail that makes the `serve` branch reachable.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'x' } })
    await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'luxury-villa',
      locale: 'ar',
      fallbackLocale: 'en',
    })
    expect(payload.findByID).toHaveBeenCalledWith(
      expect.objectContaining({ fallbackLocale: false, locale: 'ar' }),
    )
  })

  it('carries the visibility clauses into the fallback lookup', async () => {
    // Otherwise a draft that is hidden in its own locale could be reached
    // through the fallback path.
    const payload = makePayload({ findDocs: [] })
    await crossLocaleSlugTarget({
      payload,
      collection: 'properties',
      slug: 'villa',
      locale: 'ar',
      fallbackLocale: 'en',
      where: [{ status: { equals: 'published' } }],
    })
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { and: [{ slug: { equals: 'villa' } }, { status: { equals: 'published' } }] },
        locale: 'en',
      }),
    )
  })
})

describe('resolveSlugWithFallback', () => {
  const base = {
    collection: 'properties',
    slug: 'luxury-villa',
    locale: 'ar',
    fallbackLocale: 'en',
    href: (s: string, l: string) => `/${l}/properties/${encodeURIComponent(s)}`,
  }

  it('returns the direct hit with no canonical slug and never queries the fallback', async () => {
    const payload = makePayload({})
    const fetchDetail = vi.fn(async () => ({ id: 1 }))
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail })
    expect(out).toEqual({ doc: { id: 1 }, canonicalSlug: null })
    expect(payload.find).not.toHaveBeenCalled()
  })

  it('returns a null document when neither locale knows the slug', async () => {
    const payload = makePayload({ findDocs: [] })
    const fetchDetail = vi.fn(async () => null)
    expect(await resolveSlugWithFallback({ ...base, payload, fetchDetail })).toEqual({
      doc: null,
      canonicalSlug: null,
    })
  })

  it('redirects to the canonical URL for the other locale slug', async () => {
    permanentRedirect.mockClear()
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const fetchDetail = vi.fn(async (_s: string, l: string) =>
      l === 'en' ? { id: 19, via: 'en' } : null,
    )
    await resolveSlugWithFallback({ ...base, payload, fetchDetail })
    expect(permanentRedirect).toHaveBeenCalledWith(
      `/ar/properties/${encodeURIComponent('فيلا-فاخره')}`,
    )
  })

  it('reports the canonical slug alongside the document on the redirect path', async () => {
    // `generateMetadata` runs with `redirect: false`, so it never sees the
    // redirect itself — the canonical slug is how it learns where this page
    // will land and can point `<link rel="canonical">` at it.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const fetchDetail = vi.fn(async (_s: string, l: string) =>
      l === 'en' ? { id: 19, via: 'en' } : null,
    )
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail, redirect: false })
    expect(out).toEqual({ doc: { id: 19, via: 'en' }, canonicalSlug: 'فيلا-فاخره' })
  })

  it('does NOT redirect when redirect is false, but still resolves the document', async () => {
    // The whole reason the split exists: Next streams the response, so the
    // status is committed before the page body runs. `generateMetadata` must be
    // able to resolve without redirecting or it emits an empty `<title>`.
    permanentRedirect.mockClear()
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const fetchDetail = vi.fn(async (_s: string, l: string) =>
      l === 'en' ? { id: 19, via: 'en' } : null,
    )
    await resolveSlugWithFallback({ ...base, payload, fetchDetail, redirect: false })
    expect(permanentRedirect).not.toHaveBeenCalled()
  })

  it('prefers THIS locale’s document for metadata so the title matches the canonical', async () => {
    // The canonical is the Arabic slug; serving the English document here would
    // put an English `<title>` next to an Arabic canonical.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const fetchDetail = vi.fn(async (s: string, l: string) => {
      if (s === 'فيلا-فاخره' && l === 'ar') return { id: 19, via: 'ar' }
      if (s === 'luxury-villa' && l === 'en') return { id: 19, via: 'en' }
      return null
    })
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail, redirect: false })
    expect(out).toEqual({ doc: { id: 19, via: 'ar' }, canonicalSlug: 'فيلا-فاخره' })
  })

  it('falls back to the fallback-locale document if this locale’s lookup still misses', async () => {
    // e.g. the document stopped being published between the two reads. Better a
    // redirect with the wrong-language title than a 404 on a live URL.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا-فاخره' } })
    const fetchDetail = vi.fn(async (s: string, l: string) => {
      if (s === 'luxury-villa' && l === 'en') return { id: 19, via: 'en' }
      return null
    })
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail, redirect: false })
    expect(out).toEqual({ doc: { id: 19, via: 'en' }, canonicalSlug: 'فيلا-فاخره' })
  })

  it('re-runs the lookup against the fallback locale when serving, with no canonical', async () => {
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: null } })
    const fetchDetail = vi.fn(async (_s: string, l: string) =>
      l === 'en' ? { id: 19, via: 'en' } : null,
    )
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail })
    expect(out).toEqual({ doc: { id: 19, via: 'en' }, canonicalSlug: null })
    expect(fetchDetail).toHaveBeenCalledWith('luxury-villa', 'en')
  })

  it('encodes the canonical slug it hands back, same as the redirect target', async () => {
    // The two must agree: if the canonical link and the redirect disagreed on
    // encoding, a crawler would see the page as a duplicate of itself.
    const payload = makePayload({ findDocs: [{ id: 19 }], byId: { slug: 'فيلا فاخره' } })
    const fetchDetail = vi.fn(async (_s: string, l: string) =>
      l === 'en' ? { id: 19, via: 'en' } : null,
    )
    const out = await resolveSlugWithFallback({ ...base, payload, fetchDetail, redirect: false })
    expect(out.canonicalSlug).toBe('فيلا فاخره')
    expect(base.href(out.canonicalSlug as string, 'ar')).toBe(
      `/ar/properties/${encodeURIComponent('فيلا فاخره')}`,
    )
  })
})
