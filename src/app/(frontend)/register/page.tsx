'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  })

  const setField = (k: keyof typeof values, v: string) =>
    setValues((s) => ({ ...s, [k]: v }))
  const mark = (k: string) => setTouched((t) => ({ ...t, [k]: true }))

  const errors = {
    name: !values.name.trim() ? 'Full name is required.' : '',
    email: !values.email
      ? 'Email is required.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
        ? 'Enter a valid email address.'
        : '',
    phone:
      values.phone && !/^[+]?[\d\s()-]{6,}$/.test(values.phone)
        ? 'Enter a valid phone number.'
        : '',
    password:
      values.password.length < 8 ? 'Use at least 8 characters.' : '',
  }
  const firstError = (Object.keys(errors) as (keyof typeof errors)[]).find(
    (k) => errors[k],
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTouched({ name: true, email: true, phone: true, password: true })
    if (firstError) {
      setError('Please fix the highlighted fields.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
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
        body: JSON.stringify({ email: values.email, password: values.password }),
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

  const field = (name: keyof typeof values) =>
    touched[name] && errors[name] ? ' invalid' : ''

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <h2>Join RealEstate.om</h2>
        <p>
          Create an account to shortlist homes, track enquiries, and move in with confidence.
        </p>
        <ul>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Save searches and favourite listings
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Enquire with vetted agents directly
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Get alerts the moment a match appears
          </li>
        </ul>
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
          <div className={`field${field('name')}`}>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              onBlur={() => mark('name')}
              aria-invalid={touched.name && !!errors.name}
              aria-describedby={touched.name && errors.name ? 'name-err' : undefined}
              required
            />
            {touched.name && errors.name && (
              <span className="field-error" id="name-err">
                {errors.name}
              </span>
            )}
          </div>

          <div className={`field${field('email')}`}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => setField('email', e.target.value)}
              onBlur={() => mark('email')}
              aria-invalid={touched.email && !!errors.email}
              aria-describedby={touched.email && errors.email ? 'email-err' : undefined}
              required
            />
            {touched.email && errors.email && (
              <span className="field-error" id="email-err">
                {errors.email}
              </span>
            )}
          </div>

          <div className={`field${field('phone')}`}>
            <label htmlFor="phone">Phone <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(optional)</span></label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(e) => setField('phone', e.target.value)}
              onBlur={() => mark('phone')}
              aria-invalid={touched.phone && !!errors.phone}
              aria-describedby={touched.phone && errors.phone ? 'phone-err' : undefined}
            />
            {touched.phone && errors.phone && (
              <span className="field-error" id="phone-err">
                {errors.phone}
              </span>
            )}
          </div>

          <div className={`field${field('password')}`}>
            <label htmlFor="password">Password</label>
            <div className="field-input-wrap">
              <input
                id="password"
                name="password"
                type={showPw ? 'text' : 'password'}
                className="has-trail"
                autoComplete="new-password"
                value={values.password}
                onChange={(e) => setField('password', e.target.value)}
                onBlur={() => mark('password')}
                aria-invalid={touched.password && !!errors.password}
                aria-describedby={touched.password && errors.password ? 'pw-err' : undefined}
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
            {touched.password && errors.password && (
              <span className="field-error" id="pw-err">
                {errors.password}
              </span>
            )}
          </div>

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
  )
}
