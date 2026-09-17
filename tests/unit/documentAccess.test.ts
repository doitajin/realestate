import { describe, expect, it } from 'vitest'
import {
  ACCESS_RANK,
  canReadDocument,
  relationshipId,
  roleRank,
} from '@/lib/documentAccess'

describe('documentAccess.roleRank', () => {
  it('ranks roles in ascending privilege order', () => {
    expect(roleRank('public')).toBeLessThan(roleRank('customer'))
    expect(roleRank('customer')).toBeLessThan(roleRank('agent'))
    expect(roleRank('agent')).toBeLessThan(roleRank('admin'))
    expect(roleRank('admin')).toBeLessThan(roleRank('super_admin'))
  })

  it('treats anonymous and unknown roles as the public floor', () => {
    expect(roleRank(undefined)).toBe(roleRank('public'))
    expect(roleRank(null)).toBe(roleRank('public'))
    expect(roleRank('hacker')).toBe(roleRank('public'))
  })
})

describe('documentAccess.canReadDocument', () => {
  it('lets anonymous viewers read only public documents', () => {
    expect(canReadDocument('public', undefined)).toBe(true)
    expect(canReadDocument('customer', undefined)).toBe(false)
    expect(canReadDocument('agent', undefined)).toBe(false)
    expect(canReadDocument('admin', undefined)).toBe(false)
  })

  it('lets each rank read its own tier and below', () => {
    expect(canReadDocument('customer', 'customer')).toBe(true)
    expect(canReadDocument('agent', 'agent')).toBe(true)
    expect(canReadDocument('customer', 'agent')).toBe(true)
    expect(canReadDocument('agent', 'admin')).toBe(true)
    expect(canReadDocument('admin', 'super_admin')).toBe(true)
    // Higher tiers stay locked below the required rank.
    expect(canReadDocument('agent', 'customer')).toBe(false)
    expect(canReadDocument('admin', 'agent')).toBe(false)
  })

  it('fails closed on unknown or missing classification', () => {
    expect(canReadDocument(undefined, 'super_admin')).toBe(false)
    expect(canReadDocument('restricted', 'super_admin')).toBe(false)
    expect(canReadDocument('', 'admin')).toBe(false)
  })
})

describe('documentAccess.relationshipId', () => {
  it('passes through raw ids', () => {
    expect(relationshipId(42)).toBe(42)
    expect(relationshipId('doc_abc')).toBe('doc_abc')
  })

  it('unwraps populated relations, including nested ones', () => {
    expect(relationshipId({ id: 7 })).toBe(7)
    expect(relationshipId({ id: { id: 'nested' } })).toBe('nested')
  })

  it('returns null for anything that is not an id', () => {
    expect(relationshipId(null)).toBeNull()
    expect(relationshipId(undefined)).toBeNull()
    expect(relationshipId({})).toBeNull()
    expect(relationshipId('   ')).toBe('   ') // non-empty strings pass through
  })

  it('declares every documented access level', () => {
    for (const level of ['public', 'customer', 'agent', 'manager', 'admin', 'super_admin']) {
      expect(ACCESS_RANK).toHaveProperty(level)
    }
  })
})
