import { describe, it, expect } from 'vitest'
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  profileSchema,
  propertyPreferencesSchema,
  makeEnquirySchema,
  viewingSchema,
  saveSearchSchema,
  agentApplicationSchema,
  makeReviewSchema,
  mfaCodeSchema,
} from '@/lib/schemas'
import { parseForm, fieldError } from '@/lib/validation'

const futureDate = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0]
}
const pastDate = () => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

describe('registerSchema', () => {
  it('accepts a valid registration', () => {
    const r = parseForm(registerSchema, {
      name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+968 9123 4567',
      password: 'secret123',
    })
    expect(r.errors).toBeNull()
  })
  it('rejects short password and bad email', () => {
    const r = parseForm(registerSchema, {
      name: 'Jane',
      email: 'not-an-email',
      phone: '',
      password: 'short',
    })
    expect(r.errors).not.toBeNull()
    expect(fieldError(r.errors, 'password')).toMatch(/8 characters/)
    expect(fieldError(r.errors, 'email')).toMatch(/valid email/)
  })
})

describe('loginSchema', () => {
  it('requires password', () => {
    const r = parseForm(loginSchema, { email: 'a@b.com', password: '' })
    expect(fieldError(r.errors, 'password')).toMatch(/required/)
  })
})

describe('forgotPasswordSchema', () => {
  it('requires valid email', () => {
    expect(parseForm(forgotPasswordSchema, { email: '' }).errors).not.toBeNull()
  })
})

describe('resetPasswordSchema', () => {
  it('rejects mismatched passwords', () => {
    const r = parseForm(resetPasswordSchema, {
      token: 'abc',
      password: 'secret123',
      confirm: 'secret124',
    })
    expect(fieldError(r.errors, 'confirm')).toMatch(/do not match/)
  })
  it('accepts match', () => {
    const r = parseForm(resetPasswordSchema, {
      token: 'abc',
      password: 'secret123',
      confirm: 'secret123',
    })
    expect(r.errors).toBeNull()
  })
})

describe('propertyPreferencesSchema', () => {
  it('rejects min > max budget', () => {
    const r = parseForm(propertyPreferencesSchema, {
      buyRentPreference: 'buy',
      budgetMin: 500,
      budgetMax: 100,
      preferredLocations: [],
    })
    expect(fieldError(r.errors, 'budgetMax')).toMatch(/cannot exceed/)
  })
  it('accepts equal budgets', () => {
    const r = parseForm(propertyPreferencesSchema, {
      buyRentPreference: 'either',
      budgetMin: 100,
      budgetMax: 100,
      preferredLocations: ['Muscat'],
    })
    expect(r.errors).toBeNull()
  })
})

describe('profileSchema', () => {
  it('accepts optional password empty', () => {
    const r = parseForm(profileSchema, {
      name: 'Jane',
      phone: '',
      preferredLanguage: 'ar',
      password: '',
    })
    expect(r.errors).toBeNull()
  })
  it('rejects optional password below 8 chars', () => {
    const r = parseForm(profileSchema, {
      name: 'Jane',
      phone: '',
      preferredLanguage: 'en',
      password: 'short',
    })
    expect(fieldError(r.errors, 'password')).toMatch(/8 characters/)
  })
})

describe('enquiry schema', () => {
  it('requires identity for guests', () => {
    const r = parseForm(makeEnquirySchema(true), {
      message: 'Interested',
      preferredContactMethod: 'email',
      name: '',
      email: '',
      phone: '',
    })
    expect(fieldError(r.errors, 'name')).toMatch(/required/)
    expect(fieldError(r.errors, 'email')).toMatch(/required/)
  })
  it('allows empty identity when authenticated', () => {
    const r = parseForm(makeEnquirySchema(false), {
      message: 'Interested',
      preferredContactMethod: 'phone',
      name: '',
      email: '',
      phone: '',
    })
    expect(r.errors).toBeNull()
  })
})

describe('viewingSchema', () => {
  it('rejects past date', () => {
    const r = parseForm(viewingSchema, {
      date: pastDate(),
      time: '10:00',
      customerNotes: '',
    })
    expect(fieldError(r.errors, 'date')).toMatch(/future/)
  })
  it('accepts future date', () => {
    const r = parseForm(viewingSchema, {
      date: futureDate(),
      time: '10:00',
      customerNotes: '',
    })
    expect(r.errors).toBeNull()
  })
})

describe('saveSearchSchema', () => {
  it('requires a name', () => {
    expect(fieldError(parseForm(saveSearchSchema, { name: '' }).errors, 'name')).toMatch(
      /required/,
    )
  })
})

describe('agentApplicationSchema', () => {
  it('requires agreeToTerms = true', () => {
    const r = parseForm(agentApplicationSchema, {
      fullName: 'Agent',
      email: 'agent@example.com',
      phone: '',
      licenseNumber: '',
      agency: '',
      experienceYears: '',
      location: '',
      bio: '',
      agreeToTerms: false,
    })
    expect(fieldError(r.errors, 'agreeToTerms')).toMatch(/agree/)
  })
  it('rejects experienceYears > 60', () => {
    const r = parseForm(agentApplicationSchema, {
      fullName: 'Agent',
      email: 'agent@example.com',
      phone: '',
      licenseNumber: '',
      agency: '',
      experienceYears: 99,
      location: '',
      bio: '',
      agreeToTerms: true,
    })
    expect(fieldError(r.errors, 'experienceYears')).toMatch(/60/)
  })
  it('accepts a valid application', () => {
    const r = parseForm(agentApplicationSchema, {
      fullName: 'Agent',
      email: 'agent@example.com',
      phone: '+968 9000 0000',
      licenseNumber: 'RERA-1',
      agency: 'Acme',
      experienceYears: 5,
      location: 'Muscat',
      bio: 'Experienced',
      agreeToTerms: true,
    })
    expect(r.errors).toBeNull()
  })
})

describe('review schema', () => {
  it('requires reason on reject', () => {
    const r = parseForm(makeReviewSchema('reject'), { action: 'reject', reason: '' })
    expect(fieldError(r.errors, 'reason')).toMatch(/required/)
  })
  it('allows approve without reason', () => {
    const r = parseForm(makeReviewSchema('approve'), { action: 'approve', reason: '' })
    expect(r.errors).toBeNull()
  })
})

describe('mfaCodeSchema', () => {
  it('rejects non-6-digit', () => {
    expect(fieldError(parseForm(mfaCodeSchema, '123').errors, '_')).toMatch(/6-digit/)
  })
  it('accepts 6 digits', () => {
    expect(parseForm(mfaCodeSchema, '123456').errors).toBeNull()
  })
})
