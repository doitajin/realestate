import { describe, expect, it, vi } from 'vitest'
import {
  applyPropertyDefaults,
  enforceStatusTransition,
  generatePropertySlug,
  setPropertyReferenceAndDates,
  syncPrimaryAgent,
} from '@/hooks/property.hooks'

describe('enforceStatusTransition', () => {
  it('allows the documented happy-path transitions', async () => {
    const cases: Array<[string, string]> = [
      ['draft', 'pending_review'],
      ['pending_review', 'approved'],
      ['approved', 'published'],
      ['published', 'sold'],
      ['published', 'rented'],
      ['withdrawn', 'draft'],
      ['archived', 'draft'],
    ]
    for (const [prev, next] of cases) {
      const data = { status: next }
      await expect(
        enforceStatusTransition({ data, originalDoc: { status: prev }, req: { user: { role: 'agent' } } }),
      ).resolves.toBe(data)
    }
  })

  it('rejects skipped transitions (e.g. draft → published)', async () => {
    await expect(
      enforceStatusTransition({
        data: { status: 'published' },
        originalDoc: { status: 'draft' },
        req: { user: { role: 'agent' } },
      }),
    ).rejects.toThrow(/Invalid status transition/)
  })

  it('rejects a non-agent forcing sold from draft', async () => {
    await expect(
      enforceStatusTransition({
        data: { status: 'sold' },
        originalDoc: { status: 'draft' },
        req: { user: { role: 'admin' } },
      }),
    ).rejects.toThrow(/Invalid status transition/)
  })

  it('lets super_admin bypass the state machine for corrections', async () => {
    const data = { status: 'published' }
    await expect(
      enforceStatusTransition({
        data,
        originalDoc: { status: 'draft' },
        req: { user: { role: 'super_admin' } },
      }),
    ).resolves.toBe(data)
  })

  it('ignores requests without a status change (create, same status)', async () => {
    const noChange = { data: { status: 'draft' }, originalDoc: { status: 'draft' }, req: {} }
    await expect(enforceStatusTransition(noChange)).resolves.toBe(noChange.data)

    const create = { data: { status: 'draft' }, originalDoc: undefined, req: {} }
    await expect(enforceStatusTransition(create)).resolves.toBe(create.data)

    const noStatus = { data: { title: 'x' }, originalDoc: { status: 'draft' }, req: {} }
    await expect(enforceStatusTransition(noStatus)).resolves.toBe(noStatus.data)
  })
})

describe('applyPropertyDefaults', () => {
  it('seeds a valid draft state on create when agent-locked fields are absent', async () => {
    const data: any = {}
    await applyPropertyDefaults({ data, operation: 'create' })
    expect(data).toMatchObject({
      status: 'draft',
      publicationStatus: 'draft',
      verificationStatus: 'unverified',
      currency: 'OMR',
      featured: false,
    })
  })

  it('keeps values the caller was allowed to set', async () => {
    const data: any = { status: 'approved', currency: 'USD', featured: true }
    await applyPropertyDefaults({ data, operation: 'create' })
    expect(data.status).toBe('approved')
    expect(data.currency).toBe('USD')
    expect(data.featured).toBe(true)
  })

  it('does nothing on update', async () => {
    const data: any = {}
    await applyPropertyDefaults({ data, operation: 'update' })
    expect(data).toEqual({})
  })
})

describe('generatePropertySlug', () => {
  it('slugifies a string title when no slug was provided', async () => {
    const data: any = { title: 'Luxury Villa Al Mouj' }
    await generatePropertySlug({ data, originalDoc: undefined })
    expect(data.slug).toBe('luxury-villa-al-mouj')
  })

  it('falls back to the English value of a localized title', async () => {
    const data: any = { title: { en: 'Sea View Flat', ar: 'شقة بسياء البحر' } }
    await generatePropertySlug({ data, originalDoc: undefined })
    expect(data.slug).toBe('sea-view-flat')
  })

  it('never overwrites an explicit slug', async () => {
    const data: any = { title: 'Luxury Villa', slug: 'custom-slug' }
    await generatePropertySlug({ data, originalDoc: undefined })
    expect(data.slug).toBe('custom-slug')
  })

  // `slug` is localized, so the hook runs once per locale write and must produce
  // a slug *in that locale*. The ASCII-only `slugify` returns '' for Arabic, so
  // without this the Arabic page would have no URL of its own.
  describe('locale-aware', () => {
    it('builds an Arabic slug when the write locale is ar', async () => {
      const data: any = { title: { en: 'Luxury Villa', ar: 'فيلا فاخرة' } }
      await generatePropertySlug({ data, req: { locale: 'ar' } })
      expect(data.slug).toBe('فيلا-فاخره')
    })

    it('prefers the write locale over en', async () => {
      const data: any = { title: { en: 'Luxury Villa', ar: 'فيلا فاخرة' } }
      await generatePropertySlug({ data, req: { locale: 'en' } })
      expect(data.slug).toBe('luxury-villa')
    })

    it('falls back to the English title when the Arabic one is absent', async () => {
      const data: any = { title: { en: 'Luxury Villa' } }
      await generatePropertySlug({ data, req: { locale: 'ar' } })
      // Still a usable URL rather than the empty string `slugify` would give.
      expect(data.slug).toBe('luxury-villa')
    })

    it('keeps both halves of a mixed title', async () => {
      const data: any = { title: 'Luxury فيلا' }
      await generatePropertySlug({ data, req: { locale: 'ar' } })
      expect(data.slug).toBe('luxury-فيلا')
    })

    it('unwraps a stringified localized map instead of slugifying the JSON', async () => {
      const data: any = { title: '{"en":"Luxury Villa","ar":"فيلا فاخرة"}' }
      await generatePropertySlug({ data, req: { locale: 'ar' } })
      expect(data.slug).toBe('فيلا-فاخره')
    })

    it('still never overwrites an explicit slug, in any locale', async () => {
      const data: any = { title: { ar: 'فيلا فاخرة' }, slug: 'custom-slug' }
      await generatePropertySlug({ data, req: { locale: 'ar' } })
      expect(data.slug).toBe('custom-slug')
    })
  })
})

describe('syncPrimaryAgent', () => {
  it('copies the primary assignment into assignedAgent', async () => {
    const data: any = {
      agentAssignments: [
        { agent: 2, assignmentType: 'secondary' },
        { agent: 5, assignmentType: 'primary' },
      ],
    }
    await syncPrimaryAgent({ data })
    expect(data.assignedAgent).toBe(5)
  })

  it('falls back to the first assignment when none is marked primary', async () => {
    const data: any = { agentAssignments: [{ agent: 9 }] }
    await syncPrimaryAgent({ data })
    expect(data.assignedAgent).toBe(9)
  })

  it('unwraps a populated agent relation', async () => {
    const data: any = { agentAssignments: [{ agent: { id: 12 } }] }
    await syncPrimaryAgent({ data })
    expect(data.assignedAgent).toBe(12)
  })
})

describe('setPropertyReferenceAndDates', () => {
  /**
   * The reference sequence comes from the **highest reference already issued**,
   * not from `count()`. Stub `find` accordingly — `sort: '-reference'` +
   * `limit: 1` is how the hook asks for that highest value.
   */
  const payloadWithHighest = (reference: string | null) => ({
    find: vi.fn().mockResolvedValue({ docs: reference ? [{ reference }] : [] }),
  })

  it('stamps the next free PROP reference from the highest already issued', async () => {
    const payload = payloadWithHighest('PROP-000041')
    const data: any = {}
    await setPropertyReferenceAndDates({ data, originalDoc: undefined, req: { payload } })
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'properties', sort: '-reference', limit: 1 }),
    )
    expect(data.reference).toBe('PROP-000042')
  })

  it('ignores gaps, so a deleted row cannot make the next reference collide', async () => {
    // The regression this guards: 8 rows whose highest reference is `PROP-000013`.
    // A count-based sequence produced `PROP-000009`, which was already taken, and
    // the `unique` constraint then rejected every new listing.
    const payload = payloadWithHighest('PROP-000013')
    const data: any = {}
    await setPropertyReferenceAndDates({ data, originalDoc: undefined, req: { payload } })
    expect(data.reference).toBe('PROP-000014')
    expect(data.reference).not.toBe('PROP-000009')
  })

  it('starts at PROP-000001 when nothing has been issued yet', async () => {
    const payload = payloadWithHighest(null)
    const data: any = {}
    await setPropertyReferenceAndDates({ data, originalDoc: undefined, req: { payload } })
    expect(data.reference).toBe('PROP-000001')
  })

  it('sets publishedAt when transitioning into published', async () => {
    const before = Date.now()
    const data: any = { status: 'published' }
    await setPropertyReferenceAndDates({
      data,
      originalDoc: { status: 'approved', reference: 'PROP-000001' },
      req: { payload: {} },
    })
    expect(data.publishedAt).toBeDefined()
    expect(new Date(data.publishedAt).getTime()).toBeGreaterThanOrEqual(before)
  })

  it('keeps an existing reference and publishedAt', async () => {
    const data: any = { reference: 'PROP-000001', status: 'published', publishedAt: '2026-01-01T00:00:00.000Z' }
    await setPropertyReferenceAndDates({ data, originalDoc: undefined, req: { payload: {} } })
    expect(data.reference).toBe('PROP-000001')
    expect(data.publishedAt).toBe('2026-01-01T00:00:00.000Z')
  })
})
