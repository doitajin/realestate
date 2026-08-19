import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, afterAll, expect } from 'vitest'
import { issueVerificationToken, verifyToken } from '@/lib/verification'

let payload: Payload
const createdIds: string[] = []

describe('Email verification flow', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  afterAll(async () => {
    for (const id of createdIds) {
      await (payload.delete as any)({ collection: 'users', id, overrideAccess: true }).catch(
        () => undefined,
      )
    }
  })

  it('issues a token and verifies the user, then invalidates the token', async () => {
    const email = `verify-test-${Date.now()}@example.com`
    const user = await payload.create({
      collection: 'users',
      data: { name: 'Verify Test', email, password: 'password123', role: 'customer' },
      overrideAccess: true,
    } as any)
    createdIds.push(String(user.id))
    expect((user as any).emailVerified).toBe(false)

    const token = await issueVerificationToken(email)
    expect(typeof token).toBe('string')
    expect(token.length).toBeGreaterThan(10)

    const ok = await verifyToken(token)
    expect(ok).toBe(true)

    const after = (await payload.findByID({ collection: 'users', id: user.id })) as any
    expect(after.emailVerified).toBe(true)
    expect(after.emailVerificationToken).toBeNull()

    // Token must not be reusable.
    const second = await verifyToken(token)
    expect(second).toBe(false)
  })

  it('rejects an unknown token', async () => {
    const ok = await verifyToken('not-a-real-token')
    expect(ok).toBe(false)
  })
})
