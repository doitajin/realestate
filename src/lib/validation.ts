import { z } from 'zod'

/**
 * Shared Zod validation primitives + helpers for frontend forms.
 * Client-side only — server routes keep their own validation as defense-in-depth.
 *
 * ## Localisation contract
 *
 * Every message a user can read resolves through a `ValidationT` — the
 * `validation` namespace of `messages/{en,ar}.json`, supplied by the form as
 * `useTranslations('validation')`. **No primitive may hold a message literal**:
 * a literal here is unreachable by the catalogue and renders English on `/ar`.
 * That is exactly how the old `phoneSchema` leaked "Enter a valid phone number."
 * onto the Arabic contact form while every neighbouring field was localised.
 *
 * ## Why `t` is required and there is no English fallback
 *
 * This module used to default `t` to an `enValidationMessages` backed by a
 * generated `src/i18n/validation.en.json`. That file was a trap: it sat beside
 * the real catalogues, looked like a translation with a missing `ar` twin, and
 * its only consumers were the tests — so its entire effect on production was to
 * make a *forgotten* `t` argument render English on `/ar` with no failing gate.
 *
 * There is now no default. A call site that omits `t` is a compile error, and
 * the catalogue is the single source of copy for both locales.
 *
 * The one caller with no locale is `POST /api/agent-applications/register`, which
 * never displays a message — it returns `API_ERRORS` codes and the client
 * localises. It passes `nonDisplayedValidation` to state that explicitly.
 */

// ---------- Localisation ----------

export type ValidationT = (key: string, values?: Record<string, string | number>) => string

/**
 * A translator that echoes the key instead of producing copy.
 *
 * For schemas whose messages are **never displayed**: the API routes return
 * `API_ERRORS` codes and the client supplies the localised text, so the strings
 * are unreachable. Passing this states that fact — it is not a default, and a
 * schema built with it must never reach a user.
 */
export const nonDisplayedValidation: ValidationT = (key) => key

// ---------- Reusable primitives ----------

/** Oman-friendly phone: digits, spaces, +, -, optional leading 0. 8–20 chars. */
const PHONE_RE = /^[+]?[\d\s-]{8,20}$/

/** `HH:MM` / `HH:MM:SS` — exactly what `<input type="time">` emits. */
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/

/**
 * A required, trimmed string whose *type* error is localised too.
 *
 * `z.string().min(1, msg)` only localises the empty-string case. An absent or
 * non-string value falls through to Zod's built-in English — "Invalid input:
 * expected string, received undefined" — which is what an Arabic page would then
 * render. Handing the same message to the constructor covers that path as well.
 */
export const requiredField = (label: string, t: ValidationT) =>
  z
    .string({ message: t('required', { field: label }) })
    .trim()
    .min(1, t('required', { field: label }))

export const nameField = (t: ValidationT) =>
  requiredField(t('fields.name'), t).max(120, t('maxLength', { max: 120 }))

export const emailField = (t: ValidationT) =>
  z
    .string({ message: t('emailRequired') })
    .trim()
    .min(1, t('emailRequired'))
    .email(t('emailInvalid'))

export const passwordField = (t: ValidationT) =>
  z.string({ message: t('passwordMin') }).min(8, t('passwordMin'))

export const phoneField = (t: ValidationT) =>
  z
    .string({ message: t('phoneInvalid') })
    .trim()
    .regex(PHONE_RE, t('phoneInvalid'))
    .optional()
    .or(z.literal(''))

export const optionalString = (t: ValidationT, max = 2000) =>
  z
    .string()
    .trim()
    .max(max, t('maxLength', { max }))
    .optional()
    .or(z.literal(''))

/** Coerce loosely-typed form values (string|number|null|'') to number | null. */
export const nullableNumber = (
  t: ValidationT,
  { min = 0, max }: { min?: number; max?: number } = {},
) => {
  const minMessage = min === 0 ? t('minZero') : t('min', { min })
  return z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z
      .number({ message: minMessage })
      .min(min, minMessage)
      .max(max ?? Number.MAX_SAFE_INTEGER, max != null ? t('maxNumber', { max }) : undefined)
      .nullable()
      .optional(),
  )
}

export const optionalMoneyField = (t: ValidationT) => nullableNumber(t, { min: 0 })

export const experienceYearsField = (t: ValidationT) => nullableNumber(t, { min: 0, max: 60 })

const todayISO = () => new Date().toISOString().split('T')[0]

/**
 * A required date that must be *in the future* — customer bookings, where a
 * historical date is nonsense. Contrast `dateStringSchema` below.
 */
export const futureDateField = (t: ValidationT) =>
  requiredField(t('fields.date'), t)
    .refine((v) => !Number.isNaN(Date.parse(v)), t('invalidDate'))
    .refine((v) => v >= todayISO(), t('futureDate'))

/**
 * A required date-only string that must parse — but may be in the past.
 *
 * Deliberately distinct from `futureDateField`: an agent follow-up is frequently
 * back-filled after the fact. `follow-ups` carries an explicit `overdue` status
 * and the dashboard renders overdue rows, so a past date is legitimate data, not
 * an error. Requiring a future date here would reject exactly the work the CRM
 * exists to record.
 */
export const dateStringSchema = (field: string, t: ValidationT) =>
  requiredField(field, t).refine((v) => !Number.isNaN(Date.parse(v)), t('invalidDate'))

/**
 * Optional `HH:MM` / `HH:MM:SS`. An unparseable time reaches Postgres as text and
 * renders verbatim on the row, so this rejects `25:99` rather than trusting the
 * widget to have produced a valid value.
 */
export const timeStringSchema = (t: ValidationT) =>
  z.string().trim().regex(TIME_RE, t('invalidTime')).optional().or(z.literal(''))

/** A required time-of-day, format-checked. */
export const requiredTimeField = (t: ValidationT) =>
  requiredField(t('fields.time'), t).refine((v) => TIME_RE.test(v), t('invalidTime'))
