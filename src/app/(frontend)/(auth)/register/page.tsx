'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { BRAND_NAME } from '@/lib/brand'

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
    <AuthShell
      brand={
        <AuthBrandPanel
          eyebrow="Get started"
          title={`Join ${BRAND_NAME}`}
          description="Create an account to shortlist homes, track enquiries, and move in with confidence."
          bullets={[
            'Save searches and favourite listings',
            'Enquire with vetted agents directly',
            'Get alerts the moment a match appears',
          ]}
        />
      }
    >
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body gap-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold">Create account</h1>
            <p className="text-base-content/70">
              Join to save searches, shortlist properties, and enquire with agents.
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error alert-soft">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Full name</legend>
                <label className={`input w-full ${err('name') ? 'input-error' : ''}`}>
                  <input
                    name="name"
                    autoComplete="name"
                    placeholder="Jane Doe"
                    value={values.name}
                    onChange={(e) => {
                      setValues((s) => ({ ...s, name: e.target.value }))
                      revalidate('name')
                    }}
                    onBlur={() => {
                      touch('name')
                      revalidate('name')
                    }}
                    aria-invalid={!!err('name')}
                    required
                  />
                </label>
                {err('name') && <p className="label text-error">{err('name')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">Email</legend>
                <label className={`input w-full ${err('email') ? 'input-error' : ''}`}>
                  <svg className="opacity-60" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={(e) => {
                      setValues((s) => ({ ...s, email: e.target.value }))
                      revalidate('email')
                    }}
                    onBlur={() => {
                      touch('email')
                      revalidate('email')
                    }}
                    aria-invalid={!!err('email')}
                    required
                  />
                </label>
                {err('email') && <p className="label text-error">{err('email')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">Phone (optional)</legend>
                <label className={`input w-full ${err('phone') ? 'input-error' : ''}`}>
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+968 …"
                    value={values.phone}
                    onChange={(e) => {
                      setValues((s) => ({ ...s, phone: e.target.value }))
                      revalidate('phone')
                    }}
                    onBlur={() => {
                      touch('phone')
                      revalidate('phone')
                    }}
                    aria-invalid={!!err('phone')}
                  />
                </label>
                {err('phone') && <p className="label text-error">{err('phone')}</p>}
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">Password</legend>
                <PasswordInput
                  name="password"
                  autoComplete="new-password"
                  placeholder="8+ characters"
                  value={values.password}
                  onChange={(e) => {
                    setValues((s) => ({ ...s, password: e.target.value }))
                    revalidate('password')
                  }}
                  onBlur={() => {
                    touch('password')
                    revalidate('password')
                  }}
                  aria-invalid={!!err('password')}
                  error={!!err('password')}
                  required
                />
                {err('password') && <p className="label text-error">{err('password')}</p>}
              </fieldset>
            </div>

            <button type="submit" className="btn btn-primary mt-5 w-full" disabled={loading}>
              {loading && <span className="loading loading-spinner loading-sm" />}
              {loading ? 'Creating account…' : 'Sign up'}
            </button>
          </form>

          <div className="divider">or</div>

          <p className="text-center text-sm text-base-content/70">
            Already have an account?{' '}
            <Link href="/login" className="link link-primary font-medium">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  )
}
