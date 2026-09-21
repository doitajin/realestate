// @vitest-environment node
import './helpers/test-env'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { deleteTracked } from './helpers/cleanup'

/**
 * CRM collection-level integration tests (real Postgres).
 *
 * Boots Payload against DATABASE_URL and exercises the hooks that protect the
 * CRM: LEAD-/VIEW- reference generation and the agent lead-scope enforcement
 * (`enforceAgentLeadScope`) that must hold on every write path — not only the
 * /api/agent routes. Created rows are removed in afterAll; the suite touches
 * nothing outside its own uniquely-named records.
 */

const SUITE = `it-crm-${Date.now()}`
const created: Array<{ collection: string; id: number | string }> = []

let payload: Payload
let agentA: any
let agentB: any
let lead: any

const track = (collection: string, id: number | string) => created.push({ collection, id })

async function createAgent(suffix: string): Promise<any> {
  const doc = await payload.create({
    collection: 'users',
    data: {
      name: `Agent ${suffix}`,
      email: `${SUITE}-${suffix}@test.local`,
      password: `Test-${SUITE}-${suffix}-Pass!`,
      role: 'agent',
      status: 'active',
    },
    overrideAccess: true,
  })
  track('users', doc.id)
  return doc
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  agentA = await createAgent('a')
  agentB = await createAgent('b')
  lead = await payload.create({
    collection: 'enquiries',
    data: {
      message: `Integration lead ${SUITE}`,
      guestName: 'Integration Guest',
      guestEmail: `${SUITE}@test.local`,
      enquiryType: 'general',
      assignedAgent: agentA.id,
    },
    overrideAccess: true,
    draft: true,
  })
  track('enquiries', lead.id)
}, 180_000)

afterAll(async () => {
  const failures = await deleteTracked(payload, created)
  expect(failures).toEqual([])
}, 180_000)

describe('enquiries hooks', () => {
  it('generates a unique LEAD reference on create', () => {
    expect(String(lead.reference)).toMatch(/^LEAD-/)
  })

  it('assigns the lead to the given agent', () => {
    expect(Number(lead.assignedAgent?.id ?? lead.assignedAgent)).toBe(Number(agentA.id))
  })
})

describe('enforceAgentLeadScope (follow-ups)', () => {
  it('lets the assigned agent attach a follow-up to their lead', async () => {
    const followUp = await payload.create({
      collection: 'follow-ups',
      data: {
        title: `${SUITE} follow-up by A`,
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
        lead: lead.id,
        agent: agentA.id,
      },
      user: agentA,
      draft: true,
    })
    track('follow-ups', followUp.id)
    expect(followUp.id).toBeDefined()
  })

  it('rejects another agent attaching a follow-up to a lead not theirs', async () => {
    await expect(
      payload.create({
        collection: 'follow-ups',
        data: {
          title: `${SUITE} follow-up by B`,
          dueDate: new Date(Date.now() + 86_400_000).toISOString(),
          lead: lead.id,
          agent: agentB.id,
        },
        user: agentB,
        draft: true,
      }),
    ).rejects.toThrow()
  })

  it('lets an admin attach to any lead', async () => {
    const admin = await payload.create({
      collection: 'users',
      data: {
        name: 'Admin It',
        email: `${SUITE}-admin@test.local`,
        password: `Test-${SUITE}-admin-Pass!`,
        role: 'admin',
        status: 'active',
      },
      overrideAccess: true,
    })
    track('users', admin.id)
    const followUp = await payload.create({
      collection: 'follow-ups',
      data: {
        title: `${SUITE} follow-up by admin`,
        dueDate: new Date(Date.now() + 86_400_000).toISOString(),
        lead: lead.id,
        agent: agentA.id,
      },
      user: admin,
      draft: true,
    })
    track('follow-ups', followUp.id)
  })

  it('rejects a customer attaching follow-ups at all', async () => {
    const customer = await payload.create({
      collection: 'users',
      data: {
        name: 'Cust It',
        email: `${SUITE}-cust@test.local`,
        password: `Test-${SUITE}-cust-Pass!`,
        role: 'customer',
        status: 'active',
      },
      overrideAccess: true,
    })
    track('users', customer.id)
    await expect(
      payload.create({
        collection: 'follow-ups',
        data: {
          title: `${SUITE} follow-up by customer`,
          dueDate: new Date(Date.now() + 86_400_000).toISOString(),
          lead: lead.id,
        },
        user: customer,
        draft: true,
      }),
    ).rejects.toThrow()
  })
})
