import { z } from 'zod'

/**
 * Shared Zod validation primitives + helpers for frontend forms.
 * Client-side only — server routes keep their own validation as defense-in-depth.
 */

// ---------- Localisation ----------

/**
 * Translator shape compatible with next-intl's `useTranslations('validation')`.
 *
 * Validation messages must be localised, otherwise an Arabic page renders English
 * prose (this was a real bug on the contact form). Schemas that need translated
 * output take a `ValidationT` and default to `enValidationMessages`, so the API
 * routes and unit tests that consume the same schemas keep their English output.
 */
export type ValidationT = (key: string, values?: Record<string, string | number>) => string

export const enValidationMessages: ValidationT = (key, values) => {
  switch (key) {
    case 'required':
      return `${values?.field ?? 'This field'} is required.`
    case 'emailRequired':
      return 'Email is required.'
    case 'emailInvalid':
      return 'Enter a valid email address.'
    case 'phoneInvalid':
      return 'Enter a valid phone number.'
    case 'passwordMin':
      return 'Password must be at least 8 characters.'
    case 'maxLength':
      return `Must be ${values?.max} characters or fewer.`
    case 'fields.name':
      return 'Name'
    case 'fields.email':
      return 'Email'
    case 'fields.message':
      return 'Message'
    case 'fields.confirm':
      return 'Confirmation'
    case 'passwordsMismatch':
      return 'Passwords do not match.'
    case 'confirmRequired':
      return 'Please confirm your password.'
    case 'agreeTerms':
      return 'You must agree to the agent terms.'
    default:
      return key
  }
}

// ---------- Reusable primitives ----------

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .email('Enter a valid email address.')

// Oman-friendly phone: digits, spaces, +, -, optional leading 0. 8–20 chars.
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+]?[\d\s-]{8,20}$/, 'Enter a valid phone number.')
  .optional()
  .or(z.literal(''))

export const passwordSchema = z.string().min(8, 'Password must be at least 8 characters.')

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'This field is required.')
  .max(120, 'Must be 120 characters or fewer.')

export const requiredString = (label = 'This field', t: ValidationT = enValidationMessages) =>
  z.string().trim().min(1, t('required', { field: label }))

/**
 * Localisable variants of the primitives above. The English consts are kept for
 * non-React callers (API routes, tests); forms pass `useTranslations('validation')`
 * so an Arabic visitor never sees English validation prose.
 */
export const nameField = (t: ValidationT = enValidationMessages) =>
  z
    .string()
    .trim()
    .min(1, t('required', { field: t('fields.name') }))
    .max(120, t('maxLength', { max: 120 }))

export const emailField = (t: ValidationT = enValidationMessages) =>
  z.string().trim().min(1, t('emailRequired')).email(t('emailInvalid'))

export const passwordField = (t: ValidationT = enValidationMessages) =>
  z.string().min(8, t('passwordMin'))

export const optionalString = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .optional()
    .or(z.literal(''))

// Coerce loosely-typed form values (string|number|null|'') to number | null.
const toNullableNumber = (min = 0, max?: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z
      .number()
      .min(min, min === 0 ? 'Must be 0 or greater.' : `Must be at least ${min}.`)
      .max(max ?? Number.MAX_SAFE_INTEGER, max != null ? `Must be ${max} or fewer.` : undefined)
      .nullable()
      .optional(),
  )

export const optionalMoney = toNullableNumber(0)
export const experienceYearsSchema = toNullableNumber(0, 60)

const todayISO = () => new Date().toISOString().split('T')[0]

export const futureDateSchema = z
  .string()
  .min(1, 'Date is required.')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date.')
  .refine((v) => v >= todayISO(), 'Date must be in the future.')

// ---------- Helpers ----------

export type FieldError = { field: string; message: string }

/** Flatten a ZodError into a list of { field, message }. */
export function formatZodErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '_',
    message: issue.message,
  }))
}

/** Get the first error message for a field name (for inline display). */
export function fieldError(errors: FieldError[] | null, name: string): string {
  if (!errors) return ''
  return errors.find((e) => e.field === name)?.message ?? ''
}

/** Convenience: safeParse and return either the typed data or a field-error list. */
export function parseForm<T>(
  schema: z.ZodType<T>,
  input: unknown,
): { data: T; errors: null } | { data: null; errors: FieldError[] } {
  const result = schema.safeParse(input)
  if (result.success) return { data: result.data, errors: null }
  return { data: null, errors: formatZodErrors(result.error) }
}
