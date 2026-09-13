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
} from './validation'

// ---------- 1. Register ----------
export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
})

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
export const makeEnquirySchema = (requireIdentity: boolean) =>
  z.object({
    message: requiredString('Message'),
    preferredContactMethod: z.enum(['email', 'phone', 'whatsapp']).default('email'),
    name: requireIdentity ? nameSchema : nameSchema.optional().or(z.literal('')),
    email: requireIdentity ? emailSchema : emailSchema.optional().or(z.literal('')),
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
export const agentApplicationSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  licenseNumber: optionalString(80),
  agency: optionalString(120),
  experienceYears: experienceYearsSchema,
  location: optionalString(300),
  bio: optionalString(2000),
  agreeToTerms: z.boolean().refine((v) => v === true, {
    message: 'You must agree to the agent terms.',
  }),
})

// ---------- 9b. Become an agent (self-registration with password) ----------
export const becomeAgentSchema = agentApplicationSchema
  .extend({
    password: passwordSchema,
    confirm: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'Passwords do not match.',
    path: ['confirm'],
  })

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
export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  message: requiredString('Message'),
})
