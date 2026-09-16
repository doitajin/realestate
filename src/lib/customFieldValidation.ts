import type { CustomFieldDefinition } from '@/lib/customFields'
import { pickLocalized } from '@/i18n/localized'

/**
 * Enforcement for the `property-custom-fields` definition options that would
 * otherwise be decorative.
 *
 * `customFieldValues` is a single `json` field, so Payload cannot apply
 * `required` / `defaultValue` / `validationRules` to the keys inside it. This
 * module is where they become real, and it is deliberately pure: it takes the
 * values, the definitions and a locale, and returns the seeded values plus any
 * errors, so it can be unit-tested without standing up Payload.
 */

/** Server-side validation copy. Interpolated with `{{var}}`, like Payload's own. */
const MESSAGES = {
  required: {
    en: '“{{field}}” is required.',
    ar: '«{{field}}» مطلوب.',
  },
  notANumber: {
    en: '“{{field}}” must be a number.',
    ar: '«{{field}}» يجب أن يكون رقماً.',
  },
  min: {
    en: '“{{field}}” must be at least {{min}}.',
    ar: '«{{field}}» يجب ألا يقل عن {{min}}.',
  },
  max: {
    en: '“{{field}}” must be at most {{max}}.',
    ar: '«{{field}}» يجب ألا يزيد عن {{max}}.',
  },
  minLength: {
    en: '“{{field}}” must be at least {{min}} characters.',
    ar: '«{{field}}» يجب ألا يقل عن {{min}} حرفاً.',
  },
  maxLength: {
    en: '“{{field}}” must be at most {{max}} characters.',
    ar: '«{{field}}» يجب ألا يزيد عن {{max}} حرفاً.',
  },
  pattern: {
    en: '“{{field}}” does not match the required format.',
    ar: '«{{field}}» لا يطابق التنسيق المطلوب.',
  },
} as const

type MessageKey = keyof typeof MESSAGES

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  )
}

function say(key: MessageKey, locale: string, vars: Record<string, string | number>): string {
  return fill(pickLocalized(MESSAGES[key], locale), vars)
}

const NUMERIC_FIELD_TYPES = new Set(['number', 'decimal', 'measurement'])

export type CustomFieldValidationError = { path: string; message: string }

export type CustomFieldValidationOptions = {
  /** Locale for the messages and for the localized definition copy. */
  locale?: string
  /** The property's `propertyType` id, as a string. */
  propertyTypeId?: string | null
  /** Only seed `defaultValue` on create: re-seeding on update would block clearing. */
  seedDefaults?: boolean
}

export function isCustomFieldEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return false
}

function numeric(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

/** Unwraps `validationRules`, which is a free-form `json` field in the schema. */
function rulesOf(definition: CustomFieldDefinition): Record<string, unknown> {
  const rules = definition.validationRules
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) return {}
  return rules as Record<string, unknown>
}

function relationId(value: unknown): string | null {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (value && typeof value === 'object' && 'id' in value) return relationId((value as { id: unknown }).id)
  return null
}

/** Mirrors the matching rule in `PropertyCustomFieldsEditor`. */
export function customFieldAppliesTo(
  definition: CustomFieldDefinition,
  propertyTypeId?: string | null,
): boolean {
  const types = definition.propertyTypes
  if (!types || types.length === 0) return true
  if (!propertyTypeId) return true
  return types.some((type) => relationId(type) === propertyTypeId)
}

function labelOf(definition: CustomFieldDefinition, locale: string): string {
  return pickLocalized(definition.name as never, locale) || definition.key
}

/**
 * Seeds defaults (on create) and checks `required` + `validationRules` against
 * the definitions that apply to this property's type.
 *
 * Supported rule keys, from the schema's documented shape: `min` / `max`
 * (numbers, or array length for `multi_select`), `minLength` / `maxLength`
 * (strings) and `pattern` (string). Anything else is ignored so a definition can
 * carry extra metadata without blocking saves. A `pattern` that is not a valid
 * regular expression is ignored rather than failing every save — the rule is
 * broken, not the data.
 */
export function validateCustomFieldValues(
  values: Record<string, unknown>,
  definitions: CustomFieldDefinition[],
  { locale = 'en', propertyTypeId, seedDefaults = false }: CustomFieldValidationOptions = {},
): { values: Record<string, unknown>; errors: CustomFieldValidationError[] } {
  const next: Record<string, unknown> = { ...values }
  const errors: CustomFieldValidationError[] = []

  for (const definition of definitions) {
    if (definition.status !== 'active') continue
    if (!customFieldAppliesTo(definition, propertyTypeId)) continue

    const label = labelOf(definition, locale)
    const rules = rulesOf(definition)

    if (seedDefaults && isCustomFieldEmpty(next[definition.key]) && !isCustomFieldEmpty(definition.defaultValue)) {
      next[definition.key] = definition.defaultValue
    }

    const value = next[definition.key]
    if (isCustomFieldEmpty(value)) {
      if (definition.required) {
        errors.push({ path: 'customFieldValues', message: say('required', locale, { field: label }) })
      }
      continue
    }

    if (Array.isArray(value)) {
      if (typeof rules.min === 'number' && value.length < rules.min) {
        errors.push({ path: 'customFieldValues', message: say('min', locale, { field: label, min: rules.min }) })
      }
      if (typeof rules.max === 'number' && value.length > rules.max) {
        errors.push({ path: 'customFieldValues', message: say('max', locale, { field: label, max: rules.max }) })
      }
      continue
    }

    const isNumericType = NUMERIC_FIELD_TYPES.has(String(definition.fieldType ?? ''))
    const wantsNumber = isNumericType || typeof rules.min === 'number' || typeof rules.max === 'number'

    if (wantsNumber) {
      const parsed = numeric(value)
      if (parsed === undefined) {
        errors.push({ path: 'customFieldValues', message: say('notANumber', locale, { field: label }) })
        continue
      }
      if (typeof rules.min === 'number' && parsed < rules.min) {
        errors.push({ path: 'customFieldValues', message: say('min', locale, { field: label, min: rules.min }) })
      }
      if (typeof rules.max === 'number' && parsed > rules.max) {
        errors.push({ path: 'customFieldValues', message: say('max', locale, { field: label, max: rules.max }) })
      }
      continue
    }

    const text = String(value)
    if (typeof rules.minLength === 'number' && text.length < rules.minLength) {
      errors.push({ path: 'customFieldValues', message: say('minLength', locale, { field: label, min: rules.minLength }) })
    }
    if (typeof rules.maxLength === 'number' && text.length > rules.maxLength) {
      errors.push({ path: 'customFieldValues', message: say('maxLength', locale, { field: label, max: rules.maxLength }) })
    }
    if (typeof rules.pattern === 'string') {
      try {
        if (!new RegExp(rules.pattern).test(text)) {
          errors.push({ path: 'customFieldValues', message: say('pattern', locale, { field: label }) })
        }
      } catch {
        // Invalid regular expression in the definition: skip the rule.
      }
    }
  }

  return { values: next, errors }
}
