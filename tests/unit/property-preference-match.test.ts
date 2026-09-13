// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import {
  buildPreferenceConditions,
  cleanPreferredLocations,
  hasPropertyPreferences,
  purposesForPreference,
  resolveLocationIds,
} from '@/lib/propertyPreferenceMatch'

/**
 * Minimal fake Payload whose `find` is driven by a per-collection responder.
 * The real `find` is called twice for locations: once to resolve name matches
 * (a seed query) and then once per level of the parent-tree walk.
 */
function fakePayload(handlers: {
  locations?: (args: any, callIndex: number) => { docs: any[] }
  properties?: (args: any) => { docs: any[] }
}) {
  let locCalls = 0
  return {
    find: vi.fn(async (args: any) => {
      if (args.collection === 'locations') {
        const res = handlers.locations?.(args, locCalls) ?? { docs: [] }
        locCalls += 1
        return res
      }
      if (args.collection === 'properties') return handlers.properties?.(args) ?? { docs: [] }
      return { docs: [] }
    }),
  } as any
}

describe('purposesForPreference', () => {
  it('maps buy to sale only', () => {
    expect(purposesForPreference('buy')).toEqual(['sale'])
  })

  it('maps rent to both rent and lease (the DB uses both)', () => {
    expect(purposesForPreference('rent')).toEqual(['rent', 'lease'])
  })

  it('places no purpose constraint on either / unset', () => {
    expect(purposesForPreference('either')).toBeNull()
    expect(purposesForPreference(null)).toBeNull()
    expect(purposesForPreference(undefined)).toBeNull()
  })
})

describe('hasPropertyPreferences', () => {
  it('is false for null, empty and blank-only input', () => {
    expect(hasPropertyPreferences(null)).toBe(false)
    expect(hasPropertyPreferences({})).toBe(false)
    expect(hasPropertyPreferences({ preferredLocations: ['   ', ''] })).toBe(false)
  })

  it('is true when any single preference is set', () => {
    expect(hasPropertyPreferences({ buyRentPreference: 'buy' })).toBe(true)
    expect(hasPropertyPreferences({ budgetMin: 0 })).toBe(true) // 0 is a real bound
    expect(hasPropertyPreferences({ budgetMax: 250000 })).toBe(true)
    expect(hasPropertyPreferences({ preferredLocations: ['Muscat'] })).toBe(true)
  })
})

describe('cleanPreferredLocations', () => {
  it('trims, drops blanks and ignores non-strings', () => {
    expect(cleanPreferredLocations({ preferredLocations: ['  Muscat ', '', 'Seeb', 42 as any] }))
      .toEqual(['Muscat', 'Seeb'])
  })

  it('returns empty for non-array input', () => {
    expect(cleanPreferredLocations({ preferredLocations: null })).toEqual([])
    expect(cleanPreferredLocations({})).toEqual([])
  })
})

describe('resolveLocationIds', () => {
  it('walks the parent tree so a governorate match covers its descendants', async () => {
    // Muscat(1) -> Seeb(2), Bawshar(3); Seeb -> Al Mouj(4)
    const payload = fakePayload({
      locations: (_args, callIndex) => {
        if (callIndex === 0) return { docs: [{ id: 1 }] } // seed: name like 'Muscat'
        if (callIndex === 1) return { docs: [{ id: 2 }, { id: 3 }] } // children of 1
        if (callIndex === 2) return { docs: [{ id: 4 }] } // children of 2
        return { docs: [] }
      },
    })

    const { ids, matchedAny } = await resolveLocationIds(payload, ['Muscat'], 'en')
    expect(matchedAny).toBe(true)
    expect(ids.sort((a, b) => a - b)).toEqual([1, 2, 3, 4])
  })

  it('reports no match when the typed location is not catalogued', async () => {
    const payload = fakePayload({ locations: () => ({ docs: [] }) })
    const { ids, matchedAny } = await resolveLocationIds(payload, ['Atlantis'], 'en')
    expect(matchedAny).toBe(false)
    expect(ids).toEqual([])
  })

  it('does not loop forever on a parent cycle', async () => {
    // A pathological tree where every level keeps returning a new child.
    let n = 100
    const payload = fakePayload({
      locations: (_args, callIndex) => {
        if (callIndex === 0) return { docs: [{ id: 1 }] }
        return { docs: [{ id: n++ }] }
      },
    })
    const { ids } = await resolveLocationIds(payload, ['Loop'], 'en')
    // Bounded by MAX_DEPTH (6) rather than spinning indefinitely.
    expect(ids.length).toBeLessThanOrEqual(8)
  })

  it('queries both name and slug so a typed slug resolves', async () => {
    const payload = fakePayload({ locations: (_a, i) => (i === 0 ? { docs: [{ id: 7 }] } : { docs: [] }) })
    await resolveLocationIds(payload, ['al-mouj'], 'en')
    const seedCall = payload.find.mock.calls.find(
      (c: any[]) => c[0].collection === 'locations' && Array.isArray(c[0].where?.and),
    )
    expect(JSON.stringify(seedCall[0].where)).toContain('slug')
    expect(JSON.stringify(seedCall[0].where)).toContain('name')
  })
})

describe('buildPreferenceConditions', () => {
  it('returns nothing for empty preferences', async () => {
    const payload = fakePayload({})
    expect(await buildPreferenceConditions(payload, null, 'en')).toEqual([])
    expect(await buildPreferenceConditions(payload, {}, 'en')).toEqual([])
  })

  it('builds intent + budget bounds', async () => {
    const payload = fakePayload({})
    const and = await buildPreferenceConditions(
      payload,
      { buyRentPreference: 'rent', budgetMin: 100000, budgetMax: 250000 },
      'en',
    )
    expect(and).toContainEqual({ purpose: { in: ['rent', 'lease'] } })
    expect(and).toContainEqual({ price: { greater_than_equal: 100000 } })
    expect(and).toContainEqual({ price: { less_than_equal: 250000 } })
  })

  it('does not constrain purpose for "either"', async () => {
    const payload = fakePayload({})
    const and = await buildPreferenceConditions(payload, { buyRentPreference: 'either' }, 'en')
    expect(JSON.stringify(and)).not.toContain('purpose')
  })

  it('ORs catalogued location ids with free-text address columns', async () => {
    const payload = fakePayload({
      locations: (_a, i) => (i === 0 ? { docs: [{ id: 5 }] } : { docs: [] }),
    })
    const and = await buildPreferenceConditions(payload, { preferredLocations: ['Seeb'] }, 'en')
    const locClause = and.find((c) => c.or)
    expect(locClause).toBeTruthy()

    const s = JSON.stringify(locClause)
    expect(s).toContain('"in":[5]') // resolved id
    expect(s).toContain('address.city')
    expect(s).toContain('address.area')
    expect(s).toContain('address.wilayat')
    expect(s).toContain('address.governorate')
    expect(s).toContain('address.neighborhood')
  })

  it('still matches on free text when nothing is catalogued', async () => {
    // The customer typed something we have no location row for — we must not
    // over-constrain to an empty id list, which would match zero properties.
    const payload = fakePayload({ locations: () => ({ docs: [] }) })
    const and = await buildPreferenceConditions(payload, { preferredLocations: ['Nowhereville'] }, 'en')
    const s = JSON.stringify(and)
    expect(s).toContain('address.city')
    expect(s).not.toContain('"in":[]')
  })
})
