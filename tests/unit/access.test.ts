import { describe, expect, it } from 'vitest'
import {
  canAssignRole,
  deleteSuperAdminOnly,
  fieldAdminOnly,
  fieldInternalOnly,
  isAdmin,
  isAdminOrAgent,
  isGuest,
  permCreate,
  permDelete,
  permRead,
  permUpdate,
  readOwnOrAdmin,
} from '@/access'

const asUser = (role: string | undefined, id = 1) => ({ req: { user: role ? { id, role } : null } })

describe('permRead matrix', () => {
  it('denies anonymous visitors on every gated feature', () => {
    expect(permRead('properties')(asUser(undefined) as any)).toBe(false)
    expect(permRead('enquiries')(asUser(undefined) as any)).toBe(false)
    expect(permRead('audit-logs')(asUser(undefined) as any)).toBe(false)
  })

  it('grants admin and super_admin every gated feature', () => {
    for (const role of ['admin', 'super_admin']) {
      expect(permRead('audit-logs')(asUser(role) as any)).toBe(true)
      expect(permRead('consent-logs')(asUser(role) as any)).toBe(true)
    }
  })

  it('restricts agents to CRM/listing features', () => {
    for (const feature of ['properties', 'enquiries', 'follow-ups', 'viewings', 'lead-activities']) {
      expect(permRead(feature)(asUser('agent') as any)).toBe(true)
    }
    for (const feature of ['audit-logs', 'feature-flags', 'consent-logs', 'breach-logs']) {
      expect(permRead(feature)(asUser('agent') as any)).toBe(false)
    }
  })

  it('restricts customers to their own-data features', () => {
    for (const feature of ['properties', 'enquiries', 'viewings', 'favorites', 'saved-searches', 'users']) {
      expect(permRead(feature)(asUser('customer') as any)).toBe(true)
    }
    for (const feature of ['follow-ups', 'lead-activities', 'audit-logs', 'breach-logs']) {
      expect(permRead(feature)(asUser('customer') as any)).toBe(false)
    }
  })
})

describe('permCreate matrix', () => {
  it('lets customers create enquiries, viewings and notifications only', () => {
    for (const feature of ['enquiries', 'viewings', 'notifications']) {
      expect(permCreate(feature)(asUser('customer') as any)).toBe(true)
    }
    expect(permCreate('properties')(asUser('customer') as any)).toBe(false)
    expect(permCreate('users')(asUser('customer') as any)).toBe(false)
  })

  it('lets agents create listings and CRM records but not compliance rows', () => {
    expect(permCreate('properties')(asUser('agent') as any)).toBe(true)
    expect(permCreate('follow-ups')(asUser('agent') as any)).toBe(true)
    expect(permCreate('audit-logs')(asUser('agent') as any)).toBe(false)
  })

  it('denies create for anonymous users', () => {
    expect(permCreate('enquiries')(asUser(undefined) as any)).toBe(false)
  })
})

describe('permUpdate matrix', () => {
  it('lets customers update favorites and saved-searches but not properties', () => {
    expect(permUpdate('favorites')(asUser('customer') as any)).toBe(true)
    expect(permUpdate('saved-searches')(asUser('customer') as any)).toBe(true)
    expect(permUpdate('properties')(asUser('customer') as any)).toBe(false)
  })

  it('denies updates for anonymous users on everything', () => {
    expect(permUpdate('properties')(asUser(undefined) as any)).toBe(false)
  })
})

describe('permDelete', () => {
  it('is reserved to super_admin on every feature', () => {
    expect(permDelete('media')(asUser('super_admin') as any)).toBe(true)
    expect(permDelete('media')(asUser('admin') as any)).toBe(false)
    expect(permDelete('media')(asUser('agent') as any)).toBe(false)
    expect(permDelete('media')(asUser(undefined) as any)).toBe(false)
  })
})

describe('composed role helpers', () => {
  it('isAdmin admits both admin tiers only', () => {
    expect(isAdmin(asUser('admin') as any)).toBe(true)
    expect(isAdmin(asUser('super_admin') as any)).toBe(true)
    expect(isAdmin(asUser('agent') as any)).toBe(false)
  })

  it('isAdminOrAgent includes agents', () => {
    expect(isAdminOrAgent(asUser('agent') as any)).toBe(true)
    expect(isAdminOrAgent(asUser('customer') as any)).toBe(false)
  })

  it('isGuest matches exactly the unauthenticated state', () => {
    expect(isGuest(asUser(undefined) as any)).toBe(true)
    expect(isGuest(asUser('customer') as any)).toBe(false)
  })
})

describe('readOwnOrAdmin', () => {
  it('narrows non-admin reads to their own row via a where constraint', () => {
    const result = readOwnOrAdmin(asUser('customer', 42) as any)
    expect(result).toEqual({ id: { equals: 42 } })
  })

  it('returns true for admins and false for guests', () => {
    expect(readOwnOrAdmin(asUser('admin', 1) as any)).toBe(true)
    expect(readOwnOrAdmin(asUser(undefined) as any)).toBe(false)
  })
})

describe('field-level access', () => {
  it('fieldInternalOnly/fieldAdminOnly hide from customers and guests', () => {
    expect(fieldInternalOnly(asUser(undefined) as any)).toBe(false)
    expect(fieldInternalOnly(asUser('customer') as any)).toBe(false)
    expect(fieldInternalOnly(asUser('agent') as any)).toBe(true)
    expect(fieldAdminOnly(asUser('agent') as any)).toBe(false)
    expect(fieldAdminOnly(asUser('admin') as any)).toBe(true)
  })

  it('canAssignRole only lets super_admin grant super_admin', () => {
    expect(canAssignRole({ req: { user: { role: 'super_admin' } }, data: { role: 'super_admin' } } as any)).toBe(true)
    expect(canAssignRole({ req: { user: { role: 'admin' } }, data: { role: 'super_admin' } } as any)).toBe(false)
    expect(canAssignRole({ req: { user: { role: 'admin' } }, data: { role: 'agent' } } as any)).toBe(true)
    // No user = seed/CLI context: pass-through, enforced elsewhere.
    expect(canAssignRole({ req: { user: null }, data: { role: 'agent' } } as any)).toBe(true)
  })
})

describe('deleteSuperAdminOnly', () => {
  it('blocks even admins', () => {
    expect(deleteSuperAdminOnly(asUser('admin') as any)).toBe(false)
    expect(deleteSuperAdminOnly(asUser('super_admin') as any)).toBe(true)
  })
})
