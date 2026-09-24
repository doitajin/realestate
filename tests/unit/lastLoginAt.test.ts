import { beforeEach, describe, expect, it, vi } from 'vitest'
import { stampLastLoginAt } from '@/hooks/userLogin.hooks'
import { revalidateAgentCaches } from '@/hooks/entityCaches.hooks'

const revalidateTag = vi.fn()
vi.mock('next/cache', () => ({ revalidateTag: (...args: unknown[]) => revalidateTag(...args) }))

/**
 * The Security & Audit Center's "Last login" reads `users.lastLoginAt`, which
 * was written by nothing at all — every account showed "—", including the
 * signed-in super admin. These pin the write that fixes it.
 */
describe('stampLastLoginAt', () => {
  const payload = { update: vi.fn() }
  const req = { payload } as any
  const user = { id: 7, email: 'admin@realestate.om', role: 'super_admin' } as any

  beforeEach(() => {
    payload.update.mockReset()
    payload.update.mockResolvedValue(user)
  })

  it('writes lastLoginAt for the logging-in user', async () => {
    const before = Date.now()
    await stampLastLoginAt({ user, req } as any)
    expect(payload.update).toHaveBeenCalledTimes(1)
    const args = payload.update.mock.calls[0][0]
    expect(args).toMatchObject({ collection: 'users', id: 7, depth: 0 })
    expect(new Date(args.data.lastLoginAt).getTime()).toBeGreaterThanOrEqual(before)
  })

  it('returns the user, so the login hook chain keeps it', async () => {
    // Payload chains afterLogin hooks as `user = await hook(...) || user`.
    await expect(stampLastLoginAt({ user, req } as any)).resolves.toBe(user)
  })

  it('overrides access, because the field is admin-only for update', async () => {
    // `lastLoginAt` is `fieldAdminOnly`, so a customer writing their own login
    // stamp is exactly the case that needs this — without it the field would
    // silently stay NULL for every non-admin account.
    await stampLastLoginAt({ user: { id: 9, role: 'customer' } as any, req } as any)
    expect(payload.update.mock.calls[0][0].overrideAccess).toBe(true)
  })

  it('joins the login transaction instead of opening its own connection', async () => {
    // The regression this guards, observed live in pg_stat_activity: the login
    // operation writes the user row inside a transaction (addSessionToUser), so
    // the row is locked. Without `req` this write goes out on a fresh
    // connection, blocks on that lock, and the login operation waits for this
    // hook — which waits for the lock. The transaction can never commit, so the
    // request hangs forever and no one can sign in. `req` reuses the connection.
    await stampLastLoginAt({ user, req } as any)
    expect(payload.update.mock.calls[0][0].req).toBe(req)
  })

  it('propagates a failure rather than issuing a session for a rolled-back write', async () => {
    // A throw inside the login transaction kills it either way; swallowing the
    // error would only hide the fact that the session no longer exists.
    payload.update.mockRejectedValue(new Error('deadlock detected'))
    await expect(stampLastLoginAt({ user, req } as any)).rejects.toThrow('deadlock detected')
  })
})

describe('revalidateAgentCaches', () => {
  beforeEach(() => revalidateTag.mockReset())

  it('invalidates the agents tag on a normal write', async () => {
    await revalidateAgentCaches()
    expect(revalidateTag).toHaveBeenCalledWith('agents', 'max')
  })

  it('skips invalidation for the login stamp', async () => {
    await revalidateAgentCaches({ req: { context: { skipAgentCacheRevalidate: true } } })
    expect(revalidateTag).not.toHaveBeenCalled()
  })
})
