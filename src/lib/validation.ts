import { z } from 'zod'

/**
 * Shared Zod validation primitives + helpers for frontend forms.
 * Client-side only — server routes keep their own validation as defense-in-depth.
 */

// ---------- Reusable primitives ----------

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .email('Enter a valid email address.')

// Oman-friendly phone: digits, spaces, +, -, optional leading 0. 8–15 digits.
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+]?[\d\s-]{8,20}$/, 'Enter a valid phone number.')
  .optional()
  .or(z.literal(''))

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'This field is required.')
  .max(120, 'Must be 120 characters or fewer.')

export const requiredString = (label = 'This field') =>
  z.string().trim().min(1, `${label} is required.`)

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

// Today's date as YYYY-MM-DD (local), for future-date checks.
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
