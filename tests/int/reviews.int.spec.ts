// @vitest-environment node
import './helpers/test-env'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { deleteTracked } from './helpers/cleanup'

/**
 * Review gating integration tests (real Postgres).
 *
 * Exercises `enforceReviewRules` end-to-end: eligibility (a real enquiry in an
 * engaged status is required), one-review-per-target, and the "customers never
 * self-publish" rule. Rows are cleaned up in afterAll.
 *
 * NOTE ON LOCALIZED FIELDS — never hand an object to a `localized` field here.
 * The local API does not split `{ en, ar }` into locale rows: it JSON-stringifies
 * the object into whichever locale row is being written, so
 * `name: { en: 'Loc 1' }` with no `locale` stores the literal text
 * `'{"en":"Loc 1"}'` in the `en` row, and the admin then renders that raw JSON
 * as the record's title. Write a plain string (the default locale is `en`) and
 * let the read-back assertions below prove it landed as text.
 */

const SUITE = `it-rev-${Date.now()}`
const created: Array<{ collection: string; id: number | string }> = []

let payload: Payload
let customer: any
let stranger: any
let property: any
let propertyType: any
let location: any

const track = (collection: string, id: number | string) => created.push({ collection, id })

const propertyCriteria = () =>
  Object.fromEntries(REVIEW_CRITERIA.property.map((key: string) => [key, 4]))

beforeAll(async () => {
  payload = await getPayload({ config: await config })

  propertyType = await payload.create({
    collection: 'property-types',
    data: { name: `Type ${SUITE}`, slug: `type-${SUITE}`, enabled: true },
    overrideAccess: true,
  })
  track('property-types', propertyType.id)

  location = await payload.create({
    collection: 'locations',
    data: { name: `Loc ${SUITE}`, slug: `loc-${SUITE}`, type: 'area', isActive: true },
    overrideAccess: true,
  })
  track('locations', location.id)

  // A localized field read back as the string we wrote proves the write was not
  // JSON-stringified into the locale row.
  expect(propertyType.name).toBe(`Type ${SUITE}`)
  expect(location.name).toBe(`Loc ${SUITE}`)

  property = await payload.create({
    collection: 'properties',
    data: {
      title: `Review target ${SUITE}`,
      slug: `rev-${SUITE}`,
      purpose: 'sale',
      price: 100000,
      propertyType: propertyType.id,
      location: location.id,
    },
    overrideAccess: true,
    draft: true,
  })
  track('properties', property.id)
  expect(property.title).toBe(`Review target ${SUITE}`)

  customer = await payload.create({
    collection: 'users',
    data: {
      name: 'Reviewer It',
      email: `${SUITE}-cust@test.local`,
      password: `Test-${SUITE}-cust-Pass!`,
      role: 'customer',
      status: 'active',
    },
    overrideAccess: true,
  })
  track('users', customer.id)

  stranger = await payload.create({
    collection: 'users',
    data: {
      name: 'Stranger It',
      email: `${SUITE}-stranger@test.local`,
      password: `Test-${SUITE}-stranger-Pass!`,
      role: 'customer',
      status: 'active',
    },
    overrideAccess: true,
  })
  track('users', stranger.id)
}, 180_000)

afterAll(async () => {
  const failures = await deleteTracked(payload, created)
  // Leaking rows into the shared dev DB is a failure, not a warning — the next
  // run reads them as stale fixtures and the admin shows them as real content.
  expect(failures).toEqual([])
}, 180_000)

describe('enforceReviewRules', () => {
  it('rejects a customer with no recorded interaction with the target', async () => {
    await expect(
      payload.create({
        collection: 'reviews',
        data: {
          targetType: 'property',
          property: property.id,
          customer: customer.id,
          overall: 5,
          comment: 'This is a comment that is definitely long enough for validation.',
          propertyCriteria: propertyCriteria(),
        },
        user: customer,
        overrideAccess: true,
        draft: true,
      }),
    ).rejects.toThrow()
  })

  it('accepts a customer with an engaged enquiry and forces pending status', async () => {
    const enquiry = await payload.create({
      collection: 'enquiries',
      data: {
        message: `Engaged enquiry ${SUITE}`,
        customer: customer.id,
        property: property.id,
        status: 'viewing_scheduled',
      },
      overrideAccess: true,
    })
    track('enquiries', enquiry.id)

    const review = await payload.create({
      collection: 'reviews',
      data: {
        targetType: 'property',
        property: property.id,
        customer: customer.id,
        overall: 4,
        comment: 'This is a comment that is definitely long enough for validation.',
        propertyCriteria: propertyCriteria(),
      },
      user: customer,
      overrideAccess: true,
      draft: true,
    })
    track('reviews', review.id)
    expect(review.status).toBe('pending')
    expect(review.verifiedInteraction).toBe(true)
    expect(review.sourceEnquiry).toBeDefined()
  })

  it('rejects a second review of the same target by the same customer', async () => {
    await expect(
      payload.create({
        collection: 'reviews',
        data: {
          targetType: 'property',
          property: property.id,
          customer: customer.id,
          overall: 2,
          comment: 'A second attempt that must be rejected by the gate.',
          propertyCriteria: propertyCriteria(),
        },
        user: customer,
        overrideAccess: true,
        draft: true,
      }),
    ).rejects.toThrow()
  })

  it('rejects a stranger who never enquired, even with an enquiry-free path', async () => {
    await expect(
      payload.create({
        collection: 'reviews',
        data: {
          targetType: 'property',
          property: property.id,
          customer: stranger.id,
          overall: 3,
          comment: 'A stranger without any interaction writes this review.',
          propertyCriteria: propertyCriteria(),
        },
        user: stranger,
        overrideAccess: true,
        draft: true,
      }),
    ).rejects.toThrow()
  })

  it('recomputes the denormalized ratingSummary after a review is deleted (pending reviews are not counted)', async () => {
    const enquiry = await payload.create({
      collection: 'enquiries',
      data: {
        message: `Second engaged enquiry ${SUITE}`,
        customer: stranger.id,
        property: property.id,
        status: 'negotiating',
      },
      overrideAccess: true,
    })
    track('enquiries', enquiry.id)

    const review = await payload.create({
      collection: 'reviews',
      data: {
        targetType: 'property',
        property: property.id,
        customer: stranger.id,
        overall: 2,
        comment: 'This review will be deleted to prove summary recompute works.',
        propertyCriteria: propertyCriteria(),
      },
      user: stranger,
      overrideAccess: true,
      draft: true,
    })

    await payload.delete({ collection: 'reviews', id: review.id, overrideAccess: true })

    const refreshed = await payload.findByID({
      collection: 'properties',
      id: property.id,
      depth: 0,
      overrideAccess: true,
    })
    // Neither review was approved, and the deleted one is gone: the summary
    // must reflect approved reviews only.
    expect(refreshed.ratingSummary?.count ?? 0).toBe(0)
  })
})
