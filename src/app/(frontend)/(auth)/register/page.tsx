'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { FormField } from '@/components/FormField'
import { FormGrid } from '@/components/FormGrid'

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.4 3.4M6.6 6.6A18 18 0 0 0 2 11s3.5 7 10 7a9 9 0 0 0 3.4-.66" />
      <path d="m3 3 18 18" />
    </svg>
  )

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  })
  
  const { err, validateAll, touch, revalidate } = useInlineForm(registerSchema, () => values)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) {
      setError('Please fix the highlighted fields.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.message || 'Could not create account.')
        return
      }
      const loginRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: parsed.data.email, password: parsed.data.password }),
      })
      if (loginRes.ok) {
        router.push('/dashboard')
        router.refresh()
      } else {
        router.push('/login')
      }
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-wrap">
    <div className="auth-split">
      <div className="auth-brand-mobile">
        <span className="brand">RealEstate<span>.om</span></span>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside-brand">
          RealEstate<span>.om</span>
        </div>
        <h2>Join RealEstate.om</h2>
        <p>
          Create an account to shortlist homes, track enquiries, and move in with confidence.
        </p>
        <ul>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Save searches and favourite listings
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Enquire with vetted agents directly
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Get alerts the moment a match appears
          </li>
        </ul>
        <div className="auth-aside-badge">
          🏛️ Oman Real Estate Regulatory Standard
        </div>
      </aside>

      <div className="auth-panel">
        <div className="form-head">
          <h1>Create account</h1>
          <p>Join to save searches, shortlist properties, and enquire with agents.</p>
        </div>

        {error && (
          <div className="form-alert error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormGrid cols={2}>
            <FormField label="Full name" error={err('name')}>
              <input
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={(e) => { setValues(s => ({...s, name: e.target.value})); revalidate('name') }}
                onBlur={() => { touch('name'); revalidate('name') }}
                aria-invalid={!!err('name')}
                required
              />
            </FormField>

            <FormField label="Email" error={err('email')}>
              <input
                name="email"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(e) => { setValues(s => ({...s, email: e.target.value})); revalidate('email') }}
                onBlur={() => { touch('email'); revalidate('email') }}
                aria-invalid={!!err('email')}
                required
              />
            </FormField>

            <FormField label="Phone (optional)" error={err('phone')}>
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                value={values.phone}
                onChange={(e) => { setValues(s => ({...s, phone: e.target.value})); revalidate('phone') }}
                onBlur={() => { touch('phone'); revalidate('phone') }}
                aria-invalid={!!err('phone')}
              />
            </FormField>

            <FormField label="Password" error={err('password')}>
              <div className="field-input-wrap">
                <input
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  className="has-trail"
                  autoComplete="new-password"
                  value={values.password}
                  onChange={(e) => { setValues(s => ({...s, password: e.target.value})); revalidate('password') }}
                  onBlur={() => { touch('password'); revalidate('password') }}
                  aria-invalid={!!err('password')}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  aria-pressed={showPw}
                >
                  <EyeIcon open={showPw} />
                </button>
              </div>
            </FormField>
          </FormGrid>

          <div className="form-actions">
            <button
              type="submit"
              className={`btn-primary${loading ? ' btn-loading' : ''}`}
              disabled={loading}
            >
              {loading ? <span className="btn-spinner" /> : 'Sign up'}
            </button>
          </div>
        </form>

        <div className="auth-divider">or</div>
        <p className="form-alt" style={{ marginTop: 0 }}>
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
    </div>
  )
}
