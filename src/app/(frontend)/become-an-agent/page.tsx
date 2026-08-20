'use client'
import { useState } from 'react'
import Link from 'next/link'
import { agentApplicationSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'

export default function BecomeAnAgentPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    licenseNumber: '',
    agency: '',
    experienceYears: '',
    location: '',
    bio: '',
  })
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => ({ ...form, agreeToTerms })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } =
    useInlineForm(agentApplicationSchema, getValues)

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      revalidate(key)
    }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/agent-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          experienceYears:
            parsed.data.experienceYears == null
              ? undefined
              : Number(parsed.data.experienceYears),
          agreeToTerms: true,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field)
          setFieldError(data.field, data.error ?? 'Could not submit your application.')
        else setServerError(data?.error || 'Could not submit your application.')
        return
      }
      setSuccess(true)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="form-page is-wide">
        <div className="form-card">
          <div className="form-alert success" role="status">
            Your application has been received. Our team will review it and contact you by email.
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', margin: '0 0 0.5rem' }}>
            Application received
          </h1>
          <p className="muted" style={{ margin: '0 0 1.5rem' }}>
            Thank you for applying to join our agent network.
          </p>
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
        </div>
      </div>
    )
  }

  const field = (name: string) => err(name)

  return (
    <div className="form-page is-wide">
      <div className="form-card">
        <div className="form-head">
          <h1>Become an agent</h1>
          <p>
            Join our network of verified real estate professionals. Tell us about yourself and
            our team will review your application.
          </p>
        </div>

        {serverError && (
          <div className="form-alert error" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-section" style={{ border: 'none', marginTop: 0, paddingTop: 0 }}>
            <div className="form-grid form-grid--3">
              <div className={`field${field('fullName') ? ' invalid' : ''}`}>
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  maxLength={120}
                  value={form.fullName}
                  onChange={set('fullName')}
                  onBlur={() => {
                    touch('fullName')
                    revalidate('fullName')
                  }}
                  aria-invalid={!!field('fullName')}
                  required
                />
                <InlineError message={field('fullName')} />
              </div>

              <div className={`field${field('email') ? ' invalid' : ''}`}>
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                  onBlur={() => {
                    touch('email')
                    revalidate('email')
                  }}
                  aria-invalid={!!field('email')}
                  required
                />
                <InlineError message={field('email')} />
              </div>

              <div className={`field${field('phone') ? ' invalid' : ''}`}>
                <label htmlFor="phone">Phone <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={set('phone')}
                  onBlur={() => {
                    touch('phone')
                    revalidate('phone')
                  }}
                  aria-invalid={!!field('phone')}
                />
                <InlineError message={field('phone')} />
              </div>

              <div className={`field${field('licenseNumber') ? ' invalid' : ''}`}>
                <label htmlFor="licenseNumber">License number <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></label>
                <input
                  id="licenseNumber"
                  maxLength={80}
                  value={form.licenseNumber}
                  onChange={set('licenseNumber')}
                  onBlur={() => {
                    touch('licenseNumber')
                    revalidate('licenseNumber')
                  }}
                  aria-invalid={!!field('licenseNumber')}
                />
                <InlineError message={field('licenseNumber')} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Brokerage details</h3>
            <div className="form-grid form-grid--3">
              <div className={`field${field('agency') ? ' invalid' : ''}`}>
                <label htmlFor="agency">Agency / brokerage</label>
                <input
                  id="agency"
                  maxLength={120}
                  value={form.agency}
                  onChange={set('agency')}
                  onBlur={() => {
                    touch('agency')
                    revalidate('agency')
                  }}
                  aria-invalid={!!field('agency')}
                  required
                />
                <InlineError message={field('agency')} />
              </div>

              <div className={`field${field('experienceYears') ? ' invalid' : ''}`}>
                <label htmlFor="experienceYears">Years of experience <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></label>
                <input
                  id="experienceYears"
                  type="number"
                  min={0}
                  max={60}
                  value={form.experienceYears}
                  onChange={set('experienceYears')}
                  onBlur={() => {
                    touch('experienceYears')
                    revalidate('experienceYears')
                  }}
                  aria-invalid={!!field('experienceYears')}
                />
                <InlineError message={field('experienceYears')} />
              </div>

              <div className={`field col-3${field('location') ? ' invalid' : ''}`}>
                <label htmlFor="location">Primary area of operation</label>
                <input
                  id="location"
                  maxLength={120}
                  value={form.location}
                  onChange={set('location')}
                  onBlur={() => {
                    touch('location')
                    revalidate('location')
                  }}
                  aria-invalid={!!field('location')}
                  required
                />
                <InlineError message={field('location')} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">About you</h3>
            <div className={`field col-3${field('bio') ? ' invalid' : ''}`}>
              <label htmlFor="bio">About you <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></label>
              <textarea
                id="bio"
                rows={4}
                maxLength={2000}
                value={form.bio}
                onChange={set('bio')}
                onBlur={() => {
                  touch('bio')
                  revalidate('bio')
                }}
                aria-invalid={!!field('bio')}
              />
              <InlineError message={field('bio')} />
            </div>

            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={agreeToTerms}
                onChange={(e) => {
                  setAgreeToTerms(e.target.checked)
                  touch('agreeToTerms')
                  revalidate('agreeToTerms')
                }}
                aria-invalid={!!field('agreeToTerms')}
                required
              />
              <span>I agree to the agent terms and code of conduct.</span>
            </label>
            <InlineError message={field('agreeToTerms')} />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className={`btn-primary${loading ? ' btn-loading' : ''}`}
              disabled={loading}
            >
              {loading ? <span className="btn-spinner" /> : 'Submit application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
