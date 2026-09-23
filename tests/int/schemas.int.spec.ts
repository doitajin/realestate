import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { makeFollowUpSchema, makeViewingSchema } from '@/lib/schemas'
import { dateStringSchema, timeStringSchema, type ValidationT } from '@/lib/validation'
import { enValidation } from './helpers/enValidation'

/**
 * The agent follow-up form (`FollowUpForm` → `POST /api/agent/follow-ups`) had
 * no schema at all: the only guard was the browser's `required`/`maxLength`
 * attributes, which a direct POST bypasses and which say nothing about the
 * *value*. These tests pin the contract the schema now enforces, and — just as
 * importantly — the two places it deliberately declines to be strict.
 *
 * The schemas are built here rather than imported: the module exports no
 * pre-built English constants, because one a form could import by mistake
 * renders English prose on `/ar` with nothing failing.
 */

/** Built with an explicit English translator — production has no default. */
const followUpSchema = makeFollowUpSchema(enValidation)
const viewingSchema = makeViewingSchema(enValidation)

/** Structural, so a test can pass any of the schemas without union gymnastics. */
type Parseable = { safeParse: (input: unknown) => any }

const valid = {
  lead: '',
  title: 'Call back about the 3BR villa',
  priority: 'normal',
  type: 'call',
  dueDate: '2026-09-24',
  dueTime: '',
  notes: '',
}

/** The message `useInlineForm` would surface for a field: the first issue on it. */
const msgFor = (input: unknown, field: string, schema: Parseable = followUpSchema) => {
  const result = schema.safeParse(input)
  if (result.success) return undefined
  return result.error.issues.find((i: any) => String(i.path[0]) === field)?.message
}

/** Every field with at least one issue — order-independent. */
const brokenFields = (input: unknown, schema: Parseable = followUpSchema): string[] => {
  const result = schema.safeParse(input)
  if (result.success) return []
  return [...new Set(result.error.issues.map((i: any) => String(i.path[0])) as string[])].sort()
}

describe('makeFollowUpSchema — lead', () => {
  it('is optional when the form is pinned to a lead or has no picker', () => {
    expect(followUpSchema.safeParse(valid).success).toBe(true)
    expect(followUpSchema.safeParse({ ...valid, lead: '' }).success).toBe(true)
    expect(followUpSchema.safeParse({ ...valid, lead: undefined }).success).toBe(true)
  })

  it('is required when the picker is on screen', () => {
    const schema = makeFollowUpSchema(enValidation, { requireLead: true })
    expect(msgFor({ ...valid, lead: '' }, 'lead', schema)).toBe('Lead is required.')
    expect(msgFor({ ...valid, lead: undefined }, 'lead', schema)).toBe('Lead is required.')
    expect(schema.safeParse({ ...valid, lead: '42' }).success).toBe(true)
  })

  /**
   * `Number('abc')` is `NaN`, and `NaN` is falsy — so the route's `if (lead)`
   * ownership check would be skipped and the follow-up created with no lead.
   * That is exactly the orphaned row `requireLead` exists to prevent, so a
   * malformed selection has to be rejected rather than passed through.
   */
  it('rejects a non-numeric lead instead of letting it degrade to no lead', () => {
    const schema = makeFollowUpSchema(enValidation, { requireLead: true })
    expect(msgFor({ ...valid, lead: 'abc' }, 'lead', schema)).toBe('Lead is required.')
    expect(msgFor({ ...valid, lead: '1; DROP TABLE' }, 'lead', schema)).toBe('Lead is required.')
    expect(msgFor({ ...valid, lead: '-1' }, 'lead', schema)).toBe('Lead is required.')
    expect(msgFor({ ...valid, lead: '4.5' }, 'lead', schema)).toBe('Lead is required.')
    // The shape the form actually sends, and the conversion it performs.
    const parsed = schema.parse({ ...valid, lead: ' 7 ' })
    expect(Number(parsed.lead)).toBe(7)
  })
})

describe('makeFollowUpSchema — title', () => {
  it('trims and rejects blank input', () => {
    expect(followUpSchema.parse({ ...valid, title: '  Call back  ' }).title).toBe('Call back')
    expect(msgFor({ ...valid, title: '' }, 'title')).toBe('Title is required.')
    expect(msgFor({ ...valid, title: '   ' }, 'title')).toBe('Title is required.')
    // An absent value must not fall through to Zod's built-in English message.
    expect(msgFor({ ...valid, title: undefined }, 'title')).toBe('Title is required.')
    expect(msgFor({ ...valid, title: 7 }, 'title')).toBe('Title is required.')
  })

  it('caps at the same 160 characters the input advertises', () => {
    expect(followUpSchema.safeParse({ ...valid, title: 'a'.repeat(160) }).success).toBe(true)
    expect(msgFor({ ...valid, title: 'a'.repeat(161) }, 'title')).toBe(
      'Must be 160 characters or fewer.',
    )
  })
})

describe('makeFollowUpSchema — enum slugs', () => {
  it('accepts exactly the option values the collection defines', () => {
    for (const priority of ['low', 'normal', 'high', 'urgent']) {
      expect(followUpSchema.safeParse({ ...valid, priority }).success).toBe(true)
    }
    for (const type of ['call', 'email', 'whatsapp', 'visit', 'other']) {
      expect(followUpSchema.safeParse({ ...valid, type }).success).toBe(true)
    }
  })

  it('rejects a slug outside the option set', () => {
    expect(msgFor({ ...valid, priority: 'critical' }, 'priority')).toBe('Priority is required.')
    expect(msgFor({ ...valid, priority: '' }, 'priority')).toBe('Priority is required.')
    expect(msgFor({ ...valid, priority: undefined }, 'priority')).toBe('Priority is required.')
    expect(msgFor({ ...valid, type: 'sms' }, 'type')).toBe('Type is required.')
    expect(msgFor({ ...valid, type: undefined }, 'type')).toBe('Type is required.')
  })
})

describe('makeFollowUpSchema — dueDate', () => {
  it('requires a parseable date', () => {
    expect(msgFor({ ...valid, dueDate: '' }, 'dueDate')).toBe('Due date is required.')
    expect(msgFor({ ...valid, dueDate: undefined }, 'dueDate')).toBe('Due date is required.')
    expect(msgFor({ ...valid, dueDate: 'tomorrow' }, 'dueDate')).toBe('Enter a valid date.')
    expect(msgFor({ ...valid, dueDate: '2026-13-45' }, 'dueDate')).toBe('Enter a valid date.')
  })

  /**
   * The deliberate divergence from `viewingSchema`: an agent back-fills a missed
   * call, so a past due date is legitimate data (the collection carries an
   * explicit `overdue` status and the dashboard renders those rows). Requiring a
   * future date here would reject exactly the work the CRM exists to record.
   */
  it('accepts a past date, unlike the customer viewing schema', () => {
    expect(followUpSchema.safeParse({ ...valid, dueDate: '2020-01-01' }).success).toBe(true)
    expect(followUpSchema.safeParse({ ...valid, dueDate: '2026-09-23' }).success).toBe(true)
    expect(
      msgFor({ date: '2020-01-01', time: '10:00', customerNotes: '' }, 'date', viewingSchema),
    ).toBe('Date must be in the future.')
  })
})

describe('makeFollowUpSchema — dueTime', () => {
  it('accepts what <input type="time"> emits, and nothing else', () => {
    for (const dueTime of ['', '09:30', '23:59', '00:00', '09:30:00']) {
      expect(followUpSchema.safeParse({ ...valid, dueTime }).success).toBe(true)
    }
    for (const dueTime of ['25:00', '24:00', '9:30', '09:60', 'abc', '09:30 PM']) {
      expect(msgFor({ ...valid, dueTime }, 'dueTime')).toBe('Enter a valid time.')
    }
  })

  it('leaves the key empty rather than storing a placeholder', () => {
    expect(followUpSchema.parse(valid).dueTime).toBe('')
  })
})

describe('makeFollowUpSchema — notes', () => {
  it('is optional and bounded', () => {
    expect(followUpSchema.safeParse({ ...valid, notes: '' }).success).toBe(true)
    expect(followUpSchema.safeParse({ ...valid, notes: undefined }).success).toBe(true)
    expect(followUpSchema.safeParse({ ...valid, notes: 'a'.repeat(2000) }).success).toBe(true)
    expect(msgFor({ ...valid, notes: 'a'.repeat(2001) }, 'notes')).toBe(
      'Must be 2000 characters or fewer.',
    )
  })
})

/**
 * Validation copy is read by an Arabic user on `/ar`. A schema that hardcodes
 * English renders English prose there — a bug that already shipped once on the
 * contact form. These pin that the injected translator is the one consulted, for
 * *every* message the form can surface.
 */
describe('localisation', () => {
  /**
   * `fields.*` resolves to a marker of its own, so a nested call reads as
   * `required:«lead»` — proving the field label is looked up through the same
   * injected translator rather than being baked into the schema.
   */
  const tagged: ValidationT = (key, values) => {
    if (key.startsWith('fields.')) return `«${key.slice('fields.'.length)}»`
    return values?.field ? `[x] ${key}:${values.field}` : `[x] ${key}`
  }

  it('routes every message through the injected translator', () => {
    const schema = makeFollowUpSchema(tagged, { requireLead: true })
    expect(msgFor({ ...valid, lead: '' }, 'lead', schema)).toBe('[x] required:«lead»')
    expect(msgFor({ ...valid, lead: undefined }, 'lead', schema)).toBe('[x] required:«lead»')
    expect(msgFor({ ...valid, lead: 'abc' }, 'lead', schema)).toBe('[x] required:«lead»')
    expect(msgFor({ ...valid, title: '' }, 'title', schema)).toBe('[x] required:«title»')
    expect(msgFor({ ...valid, title: undefined }, 'title', schema)).toBe('[x] required:«title»')
    expect(msgFor({ ...valid, title: 'a'.repeat(161) }, 'title', schema)).toBe('[x] maxLength')
    expect(msgFor({ ...valid, priority: 'critical' }, 'priority', schema)).toBe(
      '[x] required:«priority»',
    )
    expect(msgFor({ ...valid, type: 'sms' }, 'type', schema)).toBe('[x] required:«type»')
    expect(msgFor({ ...valid, dueDate: '' }, 'dueDate', schema)).toBe('[x] required:«dueDate»')
    expect(msgFor({ ...valid, dueDate: undefined }, 'dueDate', schema)).toBe(
      '[x] required:«dueDate»',
    )
    expect(msgFor({ ...valid, dueDate: 'nope' }, 'dueDate', schema)).toBe('[x] invalidDate')
    expect(msgFor({ ...valid, dueTime: 'nope' }, 'dueTime', schema)).toBe('[x] invalidTime')
  })

  it('English copy comes from an explicit translator, never a built-in default', () => {
    const english = makeFollowUpSchema(enValidation)
    expect(msgFor({ ...valid, title: '' }, 'title', english)).toBe('Title is required.')
    expect(msgFor({ ...valid, dueTime: 'nope' }, 'dueTime', english)).toBe('Enter a valid time.')
  })

  it('dateStringSchema names the field it was given, for both failure modes', () => {
    const schema = dateStringSchema('Handover date', enValidation)
    expect(schema.safeParse('').error?.issues[0].message).toBe('Handover date is required.')
    expect(schema.safeParse(undefined).error?.issues[0].message).toBe('Handover date is required.')
    expect(schema.safeParse('nope').error?.issues[0].message).toBe('Enter a valid date.')
  })

  it('timeStringSchema stays optional', () => {
    expect(timeStringSchema(enValidation).safeParse('').success).toBe(true)
    expect(timeStringSchema(enValidation).safeParse(undefined).success).toBe(true)
    expect(timeStringSchema(enValidation).safeParse('24:00').success).toBe(false)
  })
})

/**
 * `FollowUpForm` drives every field by name — `setField('title')`,
 * `touch('title')`, `err('title')` — and `useInlineForm` only ever reports an
 * issue whose `path[0]` equals that name. A field the form collects but the
 * schema does not know about therefore produces an error that can never fire:
 * the form looks validated while nothing is actually checked. These pin the two
 * key sets together.
 */
const FORM_FIELDS = ['lead', 'title', 'priority', 'type', 'dueDate', 'dueTime', 'notes'] as const

// Compile-time half of the guard: if a form field were missing from the schema,
// this line would stop `npm run typecheck` before any test ran.
const _fieldsAreSchemaKeys: (keyof z.infer<typeof followUpSchema>)[] = [...FORM_FIELDS]
void _fieldsAreSchemaKeys

describe('form ↔ schema key alignment', () => {
  it('the schema validates exactly the fields the form collects', () => {
    const shape = Object.keys((followUpSchema as unknown as { shape: Record<string, unknown> }).shape)
    expect(shape.sort()).toEqual([...FORM_FIELDS].sort())
  })
})

describe('followUpSchema — the request body the form builds', () => {
  it('drops empty optionals instead of sending empty strings', () => {
    const parsed = followUpSchema.parse(valid)
    expect(parsed.notes || undefined).toBeUndefined()
    expect(parsed.dueTime || undefined).toBeUndefined()
    expect(parsed.priority).toBe('normal')
    expect(parsed.type).toBe('call')
  })

  it('reports every broken field in one pass, so errors are not revealed one at a time', () => {
    expect(
      brokenFields({
        lead: '',
        title: '',
        priority: 'critical',
        type: 'sms',
        dueDate: '',
        dueTime: '99:99',
        notes: '',
      }),
    ).toEqual(['dueDate', 'dueTime', 'priority', 'title', 'type'])
  })

  it('accepts the realistic happy path', () => {
    const parsed = followUpSchema.parse({
      lead: '12',
      title: 'Visit the villa',
      priority: 'high',
      type: 'visit',
      dueDate: '2026-10-01',
      dueTime: '10:30',
      notes: 'Bring the floor plan',
    })
    expect(parsed).toEqual({
      lead: '12',
      title: 'Visit the villa',
      priority: 'high',
      type: 'visit',
      dueDate: '2026-10-01',
      dueTime: '10:30',
      notes: 'Bring the floor plan',
    })
  })
})
