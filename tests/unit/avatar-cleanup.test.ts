import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteReplacedAvatar } from '../../src/lib/avatarCleanup'
import { Users } from '../../src/collections/Users'

/**
 * Avatar replacement must free the storage taken by the previous picture, but
 * it must never delete media that is still referenced or owned by someone else.
 */

const makePayload = ({
  media,
  references = 0,
  deleteError = null as Error | null,
  findError = null as Error | null,
} = {} as any) => {
  const deleted: Array<string | number> = []
  const findCalls: any[] = []
  return {
    deleted,
    findCalls,
    payload: {
      logger: { warn: vi.fn(), error: vi.fn() },
      findByID: vi.fn().mockResolvedValue(media ?? null),
      find: vi.fn(async (args: any) => {
        findCalls.push(args)
        if (findError) throw findError
        return { totalDocs: references }
      }),
      delete: vi.fn(async ({ id }: any) => {
        if (deleteError) throw deleteError
        deleted.push(id)
      }),
    } as any,
  }
}

describe('deleteReplacedAvatar', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('deletes the previous avatar when it is owned by the user and unused elsewhere', async () => {
    const { payload, deleted, findCalls } = makePayload({ media: { id: 10, uploadedBy: 7 } })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('deleted')
    expect(deleted).toEqual([10])
    // Galleries must be probed too, otherwise an avatar reused in a property
    // listing would disappear from that listing.
    const paths = findCalls.map((c) => `${c.collection}:${Object.keys(c.where)[0]}`)
    expect(paths).toContain('properties:propertyMedia.media')
    expect(paths).toContain('properties:floorPlans.file')
    expect(paths).toContain('projects:gallery')
    expect(findCalls.every((c: any) => c.overrideAccess === true)).toBe(true)
  })

  it('does nothing when there was no previous avatar', async () => {
    const { payload, deleted } = makePayload({ media: { id: 10, uploadedBy: 7 } })
    expect(await deleteReplacedAvatar({ payload, mediaId: null, userId: 7 })).toBe('skipped')
    expect(deleted).toEqual([])
  })

  it('keeps media that belongs to another user', async () => {
    const { payload, deleted } = makePayload({ media: { id: 10, uploadedBy: 99 } })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('not-owned')
    expect(deleted).toEqual([])
  })

  it('keeps media that is still referenced by another collection', async () => {
    const { payload, deleted, findCalls } = makePayload({
      media: { id: 10, uploadedBy: 7 },
      references: 1,
    })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('in-use')
    expect(deleted).toEqual([])
    expect(payload.find).toHaveBeenCalledTimes(1)
    // The very first check must exclude the owner's own row.
    expect(findCalls[0]).toMatchObject({
      collection: 'users',
      where: { avatar: { equals: 10 }, and: [{ id: { not_equals: 7 } }] },
      overrideAccess: true,
    })
  })

  it('treats a failing reference query as "in use" instead of deleting', async () => {
    const { payload, deleted } = makePayload({
      media: { id: 10, uploadedBy: 7 },
      findError: new Error('column does not exist'),
    })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('in-use')
    expect(deleted).toEqual([])
    expect(payload.logger.warn).toHaveBeenCalled()
  })

  it('reports a failure without throwing when the delete itself errors', async () => {
    const { payload } = makePayload({
      media: { id: 10, uploadedBy: 7 },
      deleteError: new Error('storage offline'),
    })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('failed')
    expect(payload.logger.error).toHaveBeenCalled()
  })

  it('skips when the media document is already gone', async () => {
    const { payload, deleted } = makePayload({ media: null })
    expect(await deleteReplacedAvatar({ payload, mediaId: 10, userId: 7 })).toBe('not-found')
    expect(deleted).toEqual([])
  })
})

describe('users.afterChange avatar cleanup wiring', () => {
  const runHook = async (payload: any, previousDoc: any, doc: any, operation = 'update') => {
    const hooks = Users.hooks?.afterChange ?? []
    // Every registered afterChange hook must run — a duplicated object key
    // would silently drop the audit hook, so assert the array length too.
    expect(hooks.length).toBeGreaterThanOrEqual(2)
    for (const hook of hooks) {
      await (hook as any)({ doc, previousDoc, req: { payload, user: { id: doc.id } }, operation })
    }
  }

  it('deletes the previous avatar when the id changes', async () => {
    const { payload, deleted } = makePayload({ media: { id: 10, uploadedBy: 7 } })
    await runHook(payload, { id: 7, avatar: 10 }, { id: 7, avatar: 11 })
    expect(deleted).toEqual([10])
  })

  it('does nothing when the avatar is unchanged (name/phone/password saves)', async () => {
    const { payload, deleted } = makePayload({ media: { id: 10, uploadedBy: 7 } })
    await runHook(payload, { id: 7, avatar: 10 }, { id: 7, avatar: 10 })
    expect(deleted).toEqual([])
  })

  it('does nothing on create', async () => {
    const { payload, deleted } = makePayload({ media: { id: 10, uploadedBy: 7 } })
    await runHook(payload, undefined, { id: 7, avatar: 10 }, 'create')
    expect(deleted).toEqual([])
  })
})
