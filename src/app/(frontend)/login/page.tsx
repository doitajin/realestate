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

const LockIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
)

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [values, setValues] = useState({ email: '', password: '' })

  const setField = (k: keyof typeof values, v: string) =>
    setValues((s) => ({ ...s, [k]: v }))

  const errors = {
    email: !values.email
      ? 'Email is required.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
        ? 'Enter a valid email address.'
        : '',
    password: !values.password ? 'Password is required.' : '',
  }
  const firstError = (Object.keys(errors) as (keyof typeof errors)[]).find(
    (k) => errors[k],
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTouched({ email: true, password: true })
    if (firstError) {
      setError('Please fix the highlighted fields.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(values),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.message || 'Invalid email or password.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <h2>Find your place in Oman</h2>
        <p>
          Verified homes, vetted agents, and neighbourhoods you can trust — all in one calm
          place.
        </p>
        <ul>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Save searches and shortlist favourites
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Message agents directly, no noise
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>
            Get alerted the moment a match appears
          </li>
        </ul>
      </aside>

      <div className="auth-panel">
        <div className="form-head">
          <h1>Log in</h1>
          <p>Welcome back. Access your saved searches and enquiries.</p>
        </div>

        {error && (
          <div className="form-alert error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className={`field${touched.email && errors.email ? ' invalid' : ''}`}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => setField('email', e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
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

          <div className={`field${touched.password && errors.password ? ' invalid' : ''}`}>
            <label htmlFor="password">Password</label>
            <div className="field-input-wrap">
              <LockIcon className="field-lead" />
              <input
                id="password"
                name="password"
                type={showPw ? 'text' : 'password'}
                className="has-lead has-trail"
                autoComplete="current-password"
                value={values.password}
                onChange={(e) => setField('password', e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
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
              {loading ? <span className="btn-spinner" /> : 'Log in'}
            </button>
          </div>
        </form>

        <div className="auth-divider">or</div>
        <p className="form-alt" style={{ marginTop: 0 }}>
          No account? <Link href="/register">Create one</Link>
        </p>
        <p className="form-alt" style={{ marginTop: '0.5rem' }}>
          <Link href="/forgot-password">Forgot your password?</Link>
        </p>
      </div>
    </div>
  )
}
