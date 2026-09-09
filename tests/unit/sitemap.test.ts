// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The dev database holds far fewer than 200 rows per collection, so the
 * "roll over into another sitemap at 200 URLs" behaviour cannot be checked by
 * eye. These tests drive the data layer with a synthetic 450-row collection
 * and assert the chunks are exact, disjoint and complete.
 */

const dataset: Record<string, Array<Record<string, unknown>>> = {}

let findCalls: Array<Record<string, unknown>> = []

const payloadStub = {
  count: vi.fn(async ({ collection }: { collection: string }) => ({
    totalDocs: dataset[collection]?.length ?? 0,
  })),
  find: vi.fn(async (args: Record<string, unknown>) => {
    findCalls.push(args)
    const collection = args.collection as string
    const limit = args.limit as number
    const page = args.page as number
    const rows = dataset[collection] ?? []
    const start = (page - 1) * limit
    return { docs: rows.slice(start, start + limit) }
  }),
}

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => payloadStub),
}))

vi.mock('@/payload.config', () => ({ default: {} }))

vi.mock('@/lib/runtimeEnv', () => ({
  getRuntimeServerUrl: () => 'https://example.com/',
}))

import {
  SITEMAP_URL_LIMIT,
  getSitemapEntries,
  getSitemapPlan,
  hreflang,
  parseSitemapId,
  renderUrlset,
} from '@/lib/sitemapData'

function seed(collection: string, n: number) {
  dataset[collection] = Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    slug: `${collection}-${i}`,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }))
}

beforeEach(() => {
  for (const key of Object.keys(dataset)) delete dataset[key]
  findCalls = []
  payloadStub.count.mockClear()
  payloadStub.find.mockClear()
})

describe('parseSitemapId', () => {
  it('round-trips an id and tolerates the .xml suffix', () => {
    expect(parseSitemapId('en-properties-0')).toEqual({
      id: 'en-properties-0',
      locale: 'en',
      group: 'properties',
      page: 0,
    })
    expect(parseSitemapId('ar-pages-2.xml')).toMatchObject({ locale: 'ar', group: 'pages', page: 2 })
  })

  it('rejects unknown locales, groups and page numbers', () => {
    expect(parseSitemapId('fr-properties-0')).toBeNull()
    expect(parseSitemapId('en-articles-0')).toBeNull()
    expect(parseSitemapId('en-properties-x')).toBeNull()
    expect(parseSitemapId('nonsense')).toBeNull()
  })
})

describe('getSitemapPlan', () => {
  it('emits one sitemap per locale and per content group', async () => {
    seed('properties', 3)
    seed('projects', 2)
    seed('developers', 1)
    seed('locations', 4)

    const ids = (await getSitemapPlan()).map((i) => i.id)

    for (const locale of ['en', 'ar']) {
      expect(ids).toContain(`${locale}-pages-0`)
      expect(ids).toContain(`${locale}-properties-0`)
      expect(ids).toContain(`${locale}-projects-0`)
      expect(ids).toContain(`${locale}-developers-0`)
      expect(ids).toContain(`${locale}-locations-0`)
    }
  })

  it('rolls a group over into extra sitemaps every 200 URLs', async () => {
    seed('properties', 450)

    const properties = (await getSitemapPlan()).filter((i) => i.group === 'properties')

    // 450 rows -> 200 + 200 + 50, for each of the two locales.
    expect(properties.filter((i) => i.locale === 'en').map((i) => i.page)).toEqual([0, 1, 2])
    expect(properties.filter((i) => i.locale === 'ar').map((i) => i.page)).toEqual([0, 1, 2])
  })

  it('omits groups that have no indexable rows', async () => {
    const ids = (await getSitemapPlan()).map((i) => i.id)
    expect(ids.some((id) => id.includes('properties'))).toBe(false)
    // The static pages group is always present.
    expect(ids).toContain('en-pages-0')
  })
})

describe('getSitemapEntries', () => {
  it('pages through a group with a stable sort and no overlap', async () => {
    seed('properties', 450)

    const all: string[] = []
    for (const page of [0, 1, 2]) {
      const entries = await getSitemapEntries({
        id: `en-properties-${page}`,
        locale: 'en',
        group: 'properties',
        page,
      })

      expect(entries.length).toBeLessThanOrEqual(SITEMAP_URL_LIMIT)
      if (page === 0) expect(entries).toHaveLength(200)
      if (page === 1) expect(entries).toHaveLength(200)
      if (page === 2) expect(entries).toHaveLength(50)

      all.push(...entries.map((e) => e.path))
    }

    // Disjoint, and together they cover every row exactly once.
    expect(new Set(all).size).toBe(450)
  })

  it('asks Payload for a stable ordering so pages cannot repeat or skip rows', async () => {
    seed('properties', 450)
    await getSitemapEntries({ id: 'en-properties-1', locale: 'en', group: 'properties', page: 1 })

    expect(findCalls[0]).toMatchObject({ sort: 'id', page: 2, limit: SITEMAP_URL_LIMIT })
  })

  it('returns the static pages only for their own chunk', async () => {
    const first = await getSitemapEntries({ id: 'en-pages-0', locale: 'en', group: 'pages', page: 0 })
    expect(first.length).toBeGreaterThan(0)
    expect(first.map((e) => e.path)).toContain('/')

    // No second chunk exists for 12 static pages; if one were requested it
    // must be empty rather than a duplicate of chunk 0.
    const second = await getSitemapEntries({
      id: 'en-pages-1',
      locale: 'en',
      group: 'pages',
      page: 1,
    })
    expect(second).toEqual([])
  })

  it('skips rows without a usable slug', async () => {
    dataset['properties'] = [
      { id: 1, slug: 'good', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 2, slug: '   ', updatedAt: '2026-01-01T00:00:00.000Z' },
      { id: 3, updatedAt: '2026-01-01T00:00:00.000Z' },
    ]

    const entries = await getSitemapEntries({
      id: 'en-properties-0',
      locale: 'en',
      group: 'properties',
      page: 0,
    })

    expect(entries.map((e) => e.path)).toEqual(['/properties/good'])
  })
})

describe('renderUrlset', () => {
  it('localizes each URL and advertises every locale plus x-default', () => {
    const xml = renderUrlset([{ path: '/properties/villa', lastModified: null }], 'en')

    expect(xml).toContain('<loc>https://example.com/en/properties/villa</loc>')
    expect(xml).toContain('hreflang="en" href="https://example.com/en/properties/villa"')
    expect(xml).toContain('hreflang="ar" href="https://example.com/ar/properties/villa"')
    expect(xml).toContain('hreflang="x-default" href="https://example.com/en/properties/villa"')
  })

  it('maps the site root to the bare locale root', () => {
    const xml = renderUrlset([{ path: '/', lastModified: null }], 'ar')
    expect(xml).toContain('<loc>https://example.com/ar</loc>')
    expect(xml).not.toContain('https://example.com/ar/')
  })

  it('emits lastmod in W3C form and drops unparseable dates', () => {
    const good = renderUrlset([{ path: '/about', lastModified: '2026-03-04T00:00:00Z' }], 'en')
    expect(good).toContain('<lastmod>2026-03-04T00:00:00.000Z</lastmod>')

    const bad = renderUrlset([{ path: '/about', lastModified: 'not-a-date' }], 'en')
    expect(bad).not.toContain('<lastmod>')
  })

  it('escapes XML-significant characters in URLs', () => {
    const xml = renderUrlset([{ path: '/properties/a&b<c>"d\'', lastModified: null }], 'en')
    expect(xml).toContain('/properties/a&amp;b&lt;c&gt;&quot;d&apos;')
    expect(xml).not.toContain('a&b<c>')
  })
})

describe('hreflang', () => {
  it('points x-default at the default locale', () => {
    expect(hreflang('/about')['x-default']).toBe('https://example.com/en/about')
  })
})
