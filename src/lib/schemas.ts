import { z } from 'zod'
import {
  emailSchema,
  phoneSchema,
  passwordSchema,
  nameSchema,
  requiredString,
  optionalString,
  optionalMoney,
  experienceYearsSchema,
  futureDateSchema,
  nameField,
  emailField,
  passwordField,
  enValidationMessages,
  type ValidationT,
} from './validation'

// ---------- 1. Register ----------
export const makeRegisterSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: nameField(t),
    email: emailField(t),
    phone: phoneSchema,
    password: passwordField(t),
  })

export const registerSchema = makeRegisterSchema()

// ---------- 2. Login ----------
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
})

// ---------- 3. Forgot password ----------
export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

// ---------- 4. Reset password ----------
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Missing reset token.'),
    password: passwordSchema,
    confirm: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'Passwords do not match.',
    path: ['confirm'],
  })

// ---------- 5. Profile ----------
export const profileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  preferredLanguage: z.enum(['en', 'ar']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .optional()
    .or(z.literal('')),
})

// ---------- 5b. Property preferences (customer-only, saved separately) ----------
export const propertyPreferencesSchema = z
  .object({
    buyRentPreference: z.enum(['buy', 'rent', 'either']),
    budgetMin: optionalMoney,
    budgetMax: optionalMoney,
    preferredLocations: z.array(z.string()).optional(),
  })
  .refine(
    (v) =>
      v.budgetMin == null ||
      v.budgetMax == null ||
      Number(v.budgetMin) <= Number(v.budgetMax),
    {
      message: 'Minimum budget cannot exceed maximum budget.',
      path: ['budgetMax'],
    },
  )

// ---------- 6. Enquiry (identity required only for guests) ----------
export const makeEnquirySchema = (requireIdentity: boolean, t: ValidationT = enValidationMessages) =>
  z.object({
    message: requiredString(t('fields.message'), t),
    preferredContactMethod: z.enum(['email', 'phone', 'whatsapp']).default('email'),
    name: requireIdentity ? nameField(t) : nameField(t).optional().or(z.literal('')),
    email: requireIdentity ? emailField(t) : emailField(t).optional().or(z.literal('')),
    phone: phoneSchema,
  })

// ---------- 7. Viewing request ----------
export const viewingSchema = z.object({
  date: futureDateSchema,
  time: z.string().min(1, 'Time is required.'),
  customerNotes: optionalString(2000),
})

// ---------- 8. Save search ----------
export const saveSearchSchema = z.object({
  name: nameSchema,
})

// ---------- 9. Become an agent ----------
export const makeAgentApplicationSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    fullName: nameField(t),
    email: emailField(t),
    phone: phoneSchema,
    licenseNumber: optionalString(80),
    agency: optionalString(120),
    experienceYears: experienceYearsSchema,
    location: optionalString(300),
    bio: optionalString(2000),
    agreeToTerms: z.boolean().refine((v) => v === true, {
      message: t('agreeTerms'),
    }),
  })

export const agentApplicationSchema = makeAgentApplicationSchema()

// ---------- 9b. Become an agent (self-registration with password) ----------
export const makeBecomeAgentSchema = (t: ValidationT = enValidationMessages) =>
  makeAgentApplicationSchema(t)
    .extend({
      password: passwordField(t),
      confirm: z.string().min(1, t('confirmRequired')),
    })
    .refine((v) => v.password === v.confirm, {
      message: t('passwordsMismatch'),
      path: ['confirm'],
    })

export const becomeAgentSchema = makeBecomeAgentSchema()

// ---------- 10. Review / reject ----------
export const makeReviewSchema = (action: 'approve' | 'publish' | 'reject') =>
  z.object({
    action: z.literal(action),
    reason:
      action === 'reject'
        ? requiredString('Rejection reason')
        : optionalString(2000),
  })

// ---------- 11. MFA verify code ----------
export const mfaCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code.')

// ---------- 12. Contact form ----------
/**
 * Localised on purpose: `ContactForm` passes `useTranslations('validation')` so an
 * Arabic visitor never sees English validation prose. Defaults to English so
 * non-React callers (tests) are unaffected.
 */
export const contactSchema = (t: ValidationT = enValidationMessages) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('required', { field: t('fields.name') }))
      .max(120, t('maxLength', { max: 120 })),
    email: z
      .string()
      .trim()
      .min(1, t('emailRequired'))
      .email(t('emailInvalid')),
    phone: phoneSchema,
    message: z.string().trim().min(1, t('required', { field: t('fields.message') })),
  })
