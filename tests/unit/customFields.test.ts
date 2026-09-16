import { describe, expect, it } from 'vitest'
import {
  canReadCustomField,
  customFieldVisibilityWhere,
  formatPublicCustomFields,
  isStaffRole,
} from '@/lib/customFields'
import { redactCustomFieldValues } from '@/hooks/customField.hooks'
import { customFieldAppliesTo, validateCustomFieldValues } from '@/lib/customFieldValidation'

const DEFINITIONS = [
  { key: 'ceiling_height', name: 'Ceiling height', status: 'active' as const, visibility: 'public' as const },
  { key: 'owner_margin', name: 'Owner margin', status: 'active' as const, visibility: 'agent' as const },
  { key: 'acquisition_note', name: 'Acquisition note', status: 'active' as const, visibility: 'internal' as const },
]

const VALUES = {
  ceiling_height: 3.2,
  owner_margin: '12%',
  acquisition_note: 'paid in full',
}

/** Runs the collection hook against a stand-in request whose definition lookup is canned. */
const runHook = (doc: unknown, role?: string) =>
  (redactCustomFieldValues as any)({
    doc,
    req: {
      user: role ? { role } : undefined,
      context: {},
      payload: { find: async () => ({ docs: DEFINITIONS }) },
    },
  })

describe('canReadCustomField', () => {
  it('exposes public definitions to everyone', () => {
    expect(canReadCustomField('public', undefined)).toBe(true)
    expect(canReadCustomField('public', 'customer')).toBe(true)
  })

  it('keeps agent and internal definitions away from the public', () => {
    expect(canReadCustomField('agent', undefined)).toBe(false)
    expect(canReadCustomField('internal', undefined)).toBe(false)
    expect(canReadCustomField('internal', 'customer')).toBe(false)
  })

  it('grades agent and internal definitions for staff', () => {
    expect(canReadCustomField('agent', 'agent')).toBe(true)
    expect(canReadCustomField('internal', 'agent')).toBe(false)
    expect(canReadCustomField('internal', 'admin')).toBe(true)
  })

  it('treats an unconfigured visibility as public and an unknown one as private', () => {
    expect(canReadCustomField(null, undefined)).toBe(true)
    expect(canReadCustomField(undefined, undefined)).toBe(true)
    expect(canReadCustomField('nonsense', 'admin')).toBe(false)
  })
})

describe('customFieldVisibilityWhere', () => {
  it('restricts anonymous callers to public definitions', () => {
    expect(customFieldVisibilityWhere(undefined)).toEqual({
      or: [
        { visibility: { in: ['public'] } },
        { visibility: { exists: false } },
      ],
    })
  })

  it('places no restriction on staff', () => {
    expect(customFieldVisibilityWhere('admin')).toBeNull()
  })
})

describe('isStaffRole', () => {
  it('covers agents and above only', () => {
    expect(isStaffRole('agent')).toBe(true)
    expect(isStaffRole('admin')).toBe(true)
    expect(isStaffRole('customer')).toBe(false)
    expect(isStaffRole(undefined)).toBe(false)
  })
})

describe('redactCustomFieldValues', () => {
  it('strips every value an anonymous visitor may not see', async () => {
    const doc = await runHook({ id: 1, customFieldValues: { ...VALUES } })
    expect(doc.customFieldValues).toEqual({ ceiling_height: 3.2 })
  })

  it('strips agent-tier values from a signed-in customer too', async () => {
    const doc = await runHook({ id: 1, customFieldValues: { ...VALUES } }, 'customer')
    expect(doc.customFieldValues).toEqual({ ceiling_height: 3.2 })
  })

  it('leaves the blob untouched for staff, so the editor cannot save back a loss', async () => {
    for (const role of ['agent', 'admin', 'super_admin']) {
      const doc = await runHook({ id: 1, customFieldValues: { ...VALUES } }, role)
      expect(doc.customFieldValues).toEqual(VALUES)
    }
  })

  it('ignores documents without a values blob', async () => {
    const doc = await runHook({ id: 1 })
    expect(doc.customFieldValues).toBeUndefined()
  })
})

describe('formatPublicCustomFields', () => {
  it('renders only the rows an anonymous visitor may see', () => {
    const rows = formatPublicCustomFields({ ...VALUES }, DEFINITIONS, {
      locale: 'en',
      booleanLabels: { yes: 'Yes', no: 'No' },
    })
    expect(rows).toEqual([{ label: 'Ceiling height', value: '3.2' }])
  })

  it('renders the agent tier for an agent but still hides the internal tier', () => {
    const rows = formatPublicCustomFields({ ...VALUES }, DEFINITIONS, {
      locale: 'en',
      role: 'agent',
      booleanLabels: { yes: 'Yes', no: 'No' },
    })
    expect(rows.map((row) => row.label)).toEqual(['Ceiling height', 'Owner margin'])
  })

  it('renders every tier for an admin', () => {
    const rows = formatPublicCustomFields({ ...VALUES }, DEFINITIONS, {
      locale: 'en',
      role: 'admin',
      booleanLabels: { yes: 'Yes', no: 'No' },
    })
    expect(rows.map((row) => row.label)).toEqual(['Ceiling height', 'Owner margin', 'Acquisition note'])
  })
})

describe('customFieldAppliesTo', () => {
  it('applies unrestricted definitions everywhere', () => {
    expect(customFieldAppliesTo({ key: 'a', name: 'A', status: 'active' }, '7')).toBe(true)
    expect(customFieldAppliesTo({ key: 'a', name: 'A', status: 'active', propertyTypes: [] }, '7')).toBe(true)
  })

  it('applies restricted definitions only to their types', () => {
    const villaOnly = { key: 'a', name: 'A', status: 'active' as const, propertyTypes: [3, 4] }
    expect(customFieldAppliesTo(villaOnly, '4')).toBe(true)
    expect(customFieldAppliesTo(villaOnly, '9')).toBe(false)
    expect(customFieldAppliesTo(villaOnly, null)).toBe(true)
  })
})

describe('validateCustomFieldValues', () => {
  const requiredField = {
    key: 'ceiling_height',
    name: 'Ceiling height',
    status: 'active' as const,
    required: true,
    fieldType: 'number',
  }

  it('reports a missing required field', () => {
    const { errors } = validateCustomFieldValues({}, [requiredField])
    expect(errors).toHaveLength(1)
    expect(errors[0].path).toBe('customFieldValues')
    expect(errors[0].message).toContain('Ceiling height')
  })

  it('accepts a satisfied required field', () => {
    expect(validateCustomFieldValues({ ceiling_height: 3.2 }, [requiredField]).errors).toEqual([])
  })

  it('localises the message', () => {
    const { errors } = validateCustomFieldValues({}, [requiredField], { locale: 'ar' })
    expect(errors[0].message).toContain('مطلوب')
    expect(errors[0].message).toContain('Ceiling height')
  })

  it('seeds defaultValue on create but never on update', () => {
    const withDefault = { ...requiredField, defaultValue: '2.7' }
    expect(validateCustomFieldValues({}, [withDefault], { seedDefaults: true }).values)
      .toEqual({ ceiling_height: '2.7' })
    expect(validateCustomFieldValues({}, [withDefault], { seedDefaults: false }).values).toEqual({})
    // Seeding satisfies `required`, so no error is raised.
    expect(validateCustomFieldValues({}, [withDefault], { seedDefaults: true }).errors).toEqual([])
  })

  it('does not overwrite a value the editor already supplied', () => {
    const withDefault = { ...requiredField, defaultValue: '2.7' }
    expect(validateCustomFieldValues({ ceiling_height: 4 }, [withDefault], { seedDefaults: true }).values)
      .toEqual({ ceiling_height: 4 })
  })

  it('enforces min and max on numbers', () => {
    const bounded = { ...requiredField, validationRules: { min: 2, max: 5 } }
    expect(validateCustomFieldValues({ ceiling_height: 1 }, [bounded]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ ceiling_height: 9 }, [bounded]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ ceiling_height: 3 }, [bounded]).errors).toEqual([])
  })

  it('rejects a non-numeric value when the field is numeric', () => {
    const { errors } = validateCustomFieldValues({ ceiling_height: 'tall' }, [requiredField])
    expect(errors).toHaveLength(1)
    expect(errors[0].message).toContain('number')
  })

  it('enforces minLength, maxLength and pattern on strings', () => {
    const text = {
      key: 'ref',
      name: 'Reference',
      status: 'active' as const,
      fieldType: 'text',
      validationRules: { minLength: 3, maxLength: 6, pattern: '^[A-Z]+$' },
    }
    expect(validateCustomFieldValues({ ref: 'AB' }, [text]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ ref: 'ABCDEFG' }, [text]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ ref: 'abc' }, [text]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ ref: 'ABC' }, [text]).errors).toEqual([])
  })

  it('treats min and max as array length for multi_select', () => {
    const multi = {
      key: 'tags',
      name: 'Tags',
      status: 'active' as const,
      fieldType: 'multi_select',
      validationRules: { min: 2, max: 3 },
    }
    expect(validateCustomFieldValues({ tags: ['a'] }, [multi]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ tags: ['a', 'b', 'c', 'd'] }, [multi]).errors).toHaveLength(1)
    expect(validateCustomFieldValues({ tags: ['a', 'b'] }, [multi]).errors).toEqual([])
  })

  it('ignores rules that are not part of the documented vocabulary', () => {
    const exotic = { ...requiredField, validationRules: { somethingElse: 1 } }
    expect(validateCustomFieldValues({ ceiling_height: 1 }, [exotic]).errors).toEqual([])
  })

  it('ignores a malformed pattern instead of blocking every save', () => {
    const broken = { ...requiredField, fieldType: 'text', validationRules: { pattern: '([' } }
    expect(validateCustomFieldValues({ ceiling_height: 'anything' }, [broken]).errors).toEqual([])
  })

  it('skips definitions that are inactive or scoped to another property type', () => {
    expect(validateCustomFieldValues({}, [{ ...requiredField, status: 'inactive' }]).errors).toEqual([])
    expect(validateCustomFieldValues({}, [{ ...requiredField, propertyTypes: [3] }], { propertyTypeId: '9' }).errors).toEqual([])
    expect(validateCustomFieldValues({}, [{ ...requiredField, propertyTypes: [3] }], { propertyTypeId: '3' }).errors)
      .toHaveLength(1)
  })
})
