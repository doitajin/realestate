import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import { enValidation } from './helpers/enValidation'
import {
  emailField,
  futureDateField,
  nameField,
  nullableNumber,
  optionalString,
  passwordField,
  phoneField,
  requiredField,
  requiredTimeField,
  timeStringSchema,
  type ValidationT,
} from '@/lib/validation'

/**
 * `src/lib/validation.ts` is invisible to `scripts/verify-admin-i18n-keys.cjs`:
 * that gate only recognises `useTranslations`/`getTranslations` *bindings*, and
 * here the translator arrives as a `t` **parameter**. So a key typo — or a key a
 * primitive emits but the catalogue never gained — renders the raw dotted path on
 * `/ar` while every existing gate stays green. These tests are that missing gate.
 */

type Tree = Record<string, unknown>

const flat = (node: unknown, prefix = '', out: Record<string, string> = {}) => {
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    for (const [k, v] of Object.entries(node as Tree)) flat(v, prefix ? `${prefix}.${k}` : k, out)
  } else if (typeof node === 'string') {
    out[prefix] = node
  }
  return out
}

const EN = flat(en.validation)
const AR = flat(ar.validation)

/** Dotted lookup, the same shape `resolveValidation` performs. */
const lookup = (tree: Tree, key: string): string | undefined =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined),
      tree,
    ) as string | undefined

/** A `ValidationT` over the Arabic catalogue — what `useTranslations('validation')` yields. */
const arT: ValidationT = (key, values) => {
  const template = lookup(ar.validation, key) ?? key
  return values
    ? template.replace(/\{(\w+)\}/g, (whole, name) =>
        values[name] === undefined ? whole : String(values[name]),
      )
    : template
}

/**
 * Every key the primitives can pass to `t()`, read out of the source rather than
 * listed by hand — a new primitive is then covered automatically, which a
 * hand-maintained list would not be.
 *
 * `\bt\(` cannot match `interpolate(` (no word boundary), so this only picks up
 * real translator calls.
 */
const sourceKeys = (): string[] => {
  const keys = new Set<string>()
  for (const file of ['src/lib/validation.ts', 'src/lib/schemas.ts']) {
    const src = fs.readFileSync(path.join(process.cwd(), file), 'utf8')
    for (const m of src.matchAll(/\bt\(\s*'([^']+)'/g)) keys.add(m[1])
  }
  return [...keys].sort()
}

describe('validation catalogue parity', () => {
  it('en and ar carry the same key set', () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort())
  })

  it('no Arabic value is left as its English text', () => {
    expect(Object.keys(EN).filter((key) => EN[key] === AR[key])).toEqual([])
  })

  /**
   * There used to be two more assertions here policing the generated
   * `src/i18n/validation.en.json` slice against the catalogue. The slice is gone:
   * it existed only to give `validation.ts` an English default, which turned a
   * forgotten `t` argument into silently-English output on `/ar`. Nothing is
   * generated now, so there is no drift left to police.
   */
})

describe('enValidation (the test helper)', () => {
  it('reaches every key in the namespace — a miss returns the key itself', () => {
    for (const key of Object.keys(EN)) {
      expect(enValidation(key), `missing: ${key}`).not.toBe(key)
    }
  })

  it('interpolates the placeholders the catalogue declares', () => {
    expect(enValidation('required', { field: 'Title' })).toBe('Title is required.')
    expect(enValidation('maxLength', { max: 160 })).toBe(
      'Must be 160 characters or fewer.',
    )
    expect(enValidation('min', { min: 5 })).toBe('Must be at least 5.')
    expect(enValidation('maxNumber', { max: 60 })).toBe('Must be 60 or fewer.')
    expect(enValidation('futureDate')).toBe('Date must be in the future.')
  })

  it('returns an unknown key verbatim rather than rendering nothing', () => {
    expect(enValidation('nope.notHere')).toBe('nope.notHere')
  })

  it('leaves an unfilled placeholder visible instead of substituting "undefined"', () => {
    expect(enValidation('required')).toBe('{field} is required.')
    expect(enValidation('required', {})).toBe('{field} is required.')
  })
})

describe('there is no English fallback left to forget to translate', () => {
  const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8')

  it('validation.ts declares no defaulted translator and imports no generated slice', () => {
    const src = read('src/lib/validation.ts')

    expect(src).not.toMatch(/ValidationT = \w+Messages/)
    // Match an *import*, not a mention in prose — the file documents the slice it
    // used to read.
    expect(src).not.toMatch(/from\s+'[^']*validation\.(?:en|ar)\.json'/)
  })

  it('every schema factory takes `t` as a required parameter', () => {
    // `t: ValidationT =` is the defaulted form — omitting `t` at a call site
    // would then compile and render English on `/ar` with nothing failing.
    expect(read('src/lib/schemas.ts')).not.toMatch(/t: ValidationT =/)
  })

  it('src/i18n holds only the real catalogues, not per-locale slices', () => {
    const files = fs.readdirSync(path.join(process.cwd(), 'src/i18n'))

    expect(files.filter((f) => /^validation\./.test(f))).toEqual([])
  })
})

describe('every key a primitive can emit exists in both locales', () => {
  const keys = sourceKeys()

  it('the extractor actually found the keys (guards the test itself)', () => {
    expect(keys.length).toBeGreaterThan(15)
    expect(keys).toContain('required')
    expect(keys).toContain('fields.dueDate')
    expect(keys).toContain('invalidTime')
    expect(keys).toContain('budgetRangeInvalid')
  })

  it.each(keys)('%s resolves in en and ar', (key) => {
    expect(EN[key], `${key} missing from messages/en.json`).toBeDefined()
    expect(AR[key], `${key} missing from messages/ar.json`).toBeDefined()
  })
})

describe('localised output', () => {
  it('an Arabic translator yields Arabic prose, not the English default', () => {
    expect(arT('required', { field: ar.validation.fields.title })).toBe('حقل العنوان مطلوب.')
    expect(arT('maxLength', { max: 160 })).toBe('يجب ألا يزيد عن 160 حرفًا.')
    expect(arT('required', { field: ar.validation.fields.title })).not.toContain('is required')
  })

  it('every primitive takes its message from the injected translator', () => {
    const first = (schema: { safeParse: (v: unknown) => any }, value: unknown) =>
      schema.safeParse(value).error?.issues[0].message

    expect(first(nameField(arT), '')).toBe('حقل الاسم مطلوب.')
    expect(first(emailField(arT), 'nope')).toBe(AR.emailInvalid)
    expect(first(phoneField(arT), 'abc')).toBe(AR.phoneInvalid)
    expect(first(passwordField(arT), 'short')).toBe(AR.passwordMin)
    expect(first(requiredField('x', arT), '')).toBe('حقل x مطلوب.')
    expect(first(optionalString(arT, 10), 'a'.repeat(11))).toBe('يجب ألا يزيد عن 10 حرفًا.')
    expect(first(futureDateField(arT), '2020-01-01')).toBe(AR.futureDate)
    expect(first(futureDateField(arT), 'nope')).toBe(AR.invalidDate)
    expect(first(requiredTimeField(arT), '25:00')).toBe(AR.invalidTime)
    expect(first(timeStringSchema(arT), '25:00')).toBe(AR.invalidTime)
    expect(first(nullableNumber(arT, { min: 0, max: 60 }), 61)).toBe('يجب ألا يزيد عن 60.')
    expect(first(nullableNumber(arT, { min: 0, max: 60 }), -1)).toBe(AR.minZero)
    // `min > 0` uses the parameterised message, not the `minZero` shortcut.
    expect(first(nullableNumber(arT, { min: 5 }), 1)).toBe('يجب ألا يقل عن 5.')
  })

  it('an absent value gets the localised type error, not Zod’s built-in English', () => {
    // Required fields only — an optional field legitimately accepts `undefined`.
    const required = [nameField(arT), emailField(arT), passwordField(arT), requiredField('x', arT)]
    for (const schema of required) {
      const message = schema.safeParse(undefined).error?.issues[0].message ?? ''
      expect(message).not.toContain('Invalid input')
      expect(message).toMatch(/[\u0600-\u06FF]/) // Arabic, not a Latin fallback
    }
  })
})
