import { z } from 'zod'
import {
  dateStringSchema,
  emailField,
  enValidationMessages,
  experienceYearsField,
  futureDateField,
  nameField,
  optionalMoneyField,
  optionalString,
  passwordField,
  phoneField,
  requiredField,
  requiredTimeField,
  timeStringSchema,
  type ValidationT,
} from './validation'

/**
 * Every schema is a `make*(t)` factory; the exported constants are the English
 * default for non-React callers (API routes, tests).
 *
 * A form that imports a *constant* instead of calling the factory renders English
 * validation prose on `/ar` — the messages never leave `enValidationMessages`.
 * Forms therefore pass `useTranslations('validation')`.
 */

// ---------- 1. Register ----------
export const makeRegisterSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: nameField(t),
    email: emailField(t),
    phone: phoneField(t),
    password: passwordField(t),
  })

export const registerSchema = makeRegisterSchema()

// ---------- 2. Login ----------
export const makeLoginSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    email: emailField(t),
    password: z
      .string({ message: t('passwordRequired') })
      .min(1, t('passwordRequired')),
  })

export const loginSchema = makeLoginSchema()

// ---------- 3. Forgot password ----------
export const makeForgotPasswordSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    email: emailField(t),
  })

export const forgotPasswordSchema = makeForgotPasswordSchema()

// ---------- 4. Reset password ----------
export const makeResetPasswordSchema = (t: ValidationT = enValidationMessages) =>
  z
    .object({
      // Not `requiredField`: the message is about a missing token, not about the
      // user leaving a field blank, so it must not be composed as "<label> is required."
      token: z
        .string({ message: t('resetTokenMissing') })
        .min(1, t('resetTokenMissing')),
      password: passwordField(t),
      confirm: z
        .string({ message: t('confirmRequired') })
        .min(1, t('confirmRequired')),
    })
    .refine((v) => v.password === v.confirm, {
      message: t('passwordsMismatch'),
      path: ['confirm'],
    })

export const resetPasswordSchema = makeResetPasswordSchema()

// ---------- 5. Profile ----------
export const makeProfileSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: nameField(t),
    phone: phoneField(t),
    preferredLanguage: z.enum(['en', 'ar']),
    password: passwordField(t).optional().or(z.literal('')),
  })

export const profileSchema = makeProfileSchema()

// ---------- 5b. Property preferences (customer-only, saved separately) ----------
export const makePropertyPreferencesSchema = (t: ValidationT = enValidationMessages) =>
  z
    .object({
      buyRentPreference: z.enum(['buy', 'rent', 'either']),
      budgetMin: optionalMoneyField(t),
      budgetMax: optionalMoneyField(t),
      preferredLocations: z.array(z.string()).optional(),
    })
    .refine(
      (v) =>
        v.budgetMin == null ||
        v.budgetMax == null ||
        Number(v.budgetMin) <= Number(v.budgetMax),
      {
        message: t('budgetRangeInvalid'),
        path: ['budgetMax'],
      },
    )

export const propertyPreferencesSchema = makePropertyPreferencesSchema()

// ---------- 6. Enquiry (identity required only for guests) ----------
export const makeEnquirySchema = (requireIdentity: boolean, t: ValidationT = enValidationMessages) =>
  z.object({
    message: requiredField(t('fields.message'), t),
    preferredContactMethod: z.enum(['email', 'phone', 'whatsapp']).default('email'),
    name: requireIdentity ? nameField(t) : nameField(t).optional().or(z.literal('')),
    email: requireIdentity ? emailField(t) : emailField(t).optional().or(z.literal('')),
    phone: phoneField(t),
  })

// ---------- 7. Viewing request ----------
export const makeViewingSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    date: futureDateField(t),
    time: requiredTimeField(t),
    customerNotes: optionalString(2000, t),
  })

export const viewingSchema = makeViewingSchema()

// ---------- 8. Save search ----------
export const makeSaveSearchSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: nameField(t),
  })

export const saveSearchSchema = makeSaveSearchSchema()

// ---------- 9. Become an agent ----------
export const makeAgentApplicationSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    fullName: nameField(t),
    email: emailField(t),
    phone: phoneField(t),
    licenseNumber: optionalString(80, t),
    agency: optionalString(120, t),
    experienceYears: experienceYearsField(t),
    location: optionalString(300, t),
    bio: optionalString(2000, t),
    agreeToTerms: z.boolean({ message: t('agreeTerms') }).refine((v) => v === true, {
      message: t('agreeTerms'),
    }),
  })

export const agentApplicationSchema = makeAgentApplicationSchema()

// ---------- 9b. Become an agent (self-registration with password) ----------
export const makeBecomeAgentSchema = (t: ValidationT = enValidationMessages) =>
  makeAgentApplicationSchema(t)
    .extend({
      password: passwordField(t),
      confirm: z
        .string({ message: t('confirmRequired') })
        .min(1, t('confirmRequired')),
    })
    .refine((v) => v.password === v.confirm, {
      message: t('passwordsMismatch'),
      path: ['confirm'],
    })

export const becomeAgentSchema = makeBecomeAgentSchema()

// ---------- 10. Review / reject ----------
export const makeReviewSchema = (
  action: 'approve' | 'publish' | 'reject',
  t: ValidationT = enValidationMessages,
) =>
  z.object({
    action: z.literal(action),
    reason:
      action === 'reject'
        ? requiredField(t('fields.reason'), t)
        : optionalString(2000, t),
  })

// ---------- 11. MFA verify code ----------
export const makeMfaCodeSchema = (t: ValidationT = enValidationMessages) =>
  z
    .string({ message: t('mfaCodeInvalid') })
    .trim()
    .regex(/^\d{6}$/, t('mfaCodeInvalid'))

export const mfaCodeSchema = makeMfaCodeSchema()

// ---------- 12. Contact form ----------
export const contactSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: nameField(t),
    email: emailField(t),
    phone: phoneField(t),
    message: requiredField(t('fields.message'), t),
  })

// ---------- 13. Agent follow-up ----------
/**
 * Agent-side follow-up creation (`FollowUpForm` → `POST /api/agent/follow-ups`).
 *
 * Validates the *form state* — every value is a string — so the request body is
 * built from the parsed result rather than from raw state. `priority` and `type`
 * are locale-independent slugs, matching the `select` options on the collection;
 * the labels a user reads come from the `agentLead` catalogue
 * (`priorityLow`…`typeOther`), never from the slug.
 *
 * `requireLead` is true only when the form is *not* pinned to a lead. The form's
 * own contract is that an unattached follow-up "cannot be actioned" (it is
 * orphaned from the customer), but the route treats `lead` as optional and a
 * `create` access function cannot scope a row — so this is the only place that
 * rule can be enforced. It mirrors the `required` attribute the lead picker
 * already carried, rather than tightening it: when the picker is not rendered
 * (agent with no leads) demanding a lead would produce an error the user has no
 * control to clear.
 *
 * The lead must be *digits*: the form sends `Number(lead)`, and `Number('abc')`
 * is `NaN` — falsy, so the route's `if (lead)` ownership check would be skipped
 * and the follow-up created with no lead at all. The digit test is what stops a
 * malformed selection from silently producing the orphaned row this schema exists
 * to prevent. It reports the same message as an empty selection ("pick a lead").
 *
 * `dueDate` may be in the past — see `dateStringSchema`. `viewingSchema` uses
 * `futureDateField` because a customer booking cannot be historical; a
 * back-filled follow-up can.
 */
export const makeFollowUpSchema = (
  { requireLead = false }: { requireLead?: boolean } = {},
  t: ValidationT = enValidationMessages,
) =>
  z.object({
    lead: requireLead
      ? requiredField(t('fields.lead'), t).regex(
          /^\d+$/,
          t('required', { field: t('fields.lead') }),
        )
      : optionalString(40, t),
    title: requiredField(t('fields.title'), t).max(160, t('maxLength', { max: 160 })),
    priority: z.enum(['low', 'normal', 'high', 'urgent'], {
      message: t('required', { field: t('fields.priority') }),
    }),
    type: z.enum(['call', 'email', 'whatsapp', 'visit', 'other'], {
      message: t('required', { field: t('fields.type') }),
    }),
    dueDate: dateStringSchema(t('fields.dueDate'), t),
    dueTime: timeStringSchema(t),
    notes: optionalString(2000, t),
  })

export const followUpSchema = makeFollowUpSchema()
