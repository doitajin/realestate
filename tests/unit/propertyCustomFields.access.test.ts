import { describe, expect, it } from 'vitest'
import { PropertyCustomFields } from '@/collections/PropertyCustomFields'

const updateAccess = PropertyCustomFields.access!.update as any

const runUpdate = (role?: string) =>
  updateAccess({ req: { user: role ? { role } : undefined } })

/** Depth-first search for a field by `name` across tabs / rows / arrays. */
function findField(fields: any[], name: string): any {
  for (const f of fields) {
    if (f.name === name) return f
    if (f.type === 'tabs' && Array.isArray(f.tabs)) {
      for (const tab of f.tabs) {
        const found = findField(tab.fields ?? [], name)
        if (found) return found
      }
    }
    if (Array.isArray(f.fields)) {
      const found = findField(f.fields, name)
      if (found) return found
    }
  }
  return undefined
}

const allFields = (PropertyCustomFields.fields ?? []) as any[]

describe('PropertyCustomFields.update access', () => {
  it('lets admins and super_admins update any definition', () => {
    expect(runUpdate('admin')).toBe(true)
    expect(runUpdate('super_admin')).toBe(true)
  })

  it('blocks anonymous and customer callers', () => {
    expect(runUpdate(undefined)).toBe(false)
    expect(runUpdate('customer')).toBe(false)
  })

  it('scopes agents to public/agent definitions, never internal', () => {
    const where = runUpdate('agent')
    // Must be a row-restricting where clause, NOT a blanket `true`.
    expect(where).not.toBe(true)
    expect(where).toBeTypeOf('object')

    const or = (where as any).or
    expect(Array.isArray(or)).toBe(true)

    const inClauses = or.flatMap((c: any) => (c.visibility?.in ? c.visibility.in : []))
    expect(inClauses).toContain('public')
    expect(inClauses).toContain('agent')
    // The escalation hole: an agent must not be able to target an internal row.
    expect(inClauses).not.toContain('internal')
  })
})

describe('PropertyCustomFields localized + required fields', () => {
  it('keeps `name` localized but not required (no ar-write trap)', () => {
    const name = findField(allFields, 'name')
    expect(name).toBeDefined()
    expect(name.localized).toBe(true)
    expect(name.required).not.toBe(true)
  })

  it('keeps options[].label localized but not required', () => {
    const options = findField(allFields, 'options')
    expect(options).toBeDefined()
    const label = findField(options.fields ?? [], 'label')
    expect(label).toBeDefined()
    expect(label.localized).toBe(true)
    expect(label.required).not.toBe(true)
  })
})
