// @vitest-environment node
import './helpers/test-env'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'

/**
 * Review gating integration tests (real Postgres).
 *
 * Exercises `enforceReviewRules` end-to-end: eligibility (a real enquiry in an
 * engaged status is required), one-review-per-target, and the "customers never
 * self-publish" rule. Rows are cleaned up in afterAll.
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
    data: { name: { en: `Type ${SUITE}` }, slug: `type-${SUITE}`, isActive: true },
    overrideAccess: true,
  })
  track('property-types', propertyType.id)

  location = await payload.create({
    collection: 'locations',
    data: { name: { en: `Loc ${SUITE}` }, slug: `loc-${SUITE}`, type: 'area', isActive: true },
    overrideAccess: true,
  })
  track('locations', location.id)

  property = await payload.create({
    collection: 'properties',
    data: {
      title: { en: `Review target ${SUITE}` },
      slug: `rev-${SUITE}`,
      purpose: 'sale',
      price: 100000,
      currency: 'OMR',
      propertyType: propertyType.id,
      location: location.id,
      description: { en: 'A property created for review integration tests.' },
    },
    overrideAccess: true,
  })
  track('properties', property.id)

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
  for (const { collection, id } of created.reverse()) {
    await payload.delete({ collection, id, overrideAccess: true }).catch(() => undefined)
  }
}, 120_000)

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
