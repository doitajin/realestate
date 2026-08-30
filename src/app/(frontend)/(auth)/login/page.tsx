'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loginSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { AuthShell } from '@/components/auth/AuthShell'
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel'
import { PasswordInput } from '@/components/auth/PasswordInput'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [values, setValues] = useState({ email: '', password: '' })

  const { err, validateAll, touch, revalidate } = useInlineForm(loginSchema, () => values)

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
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(parsed.data),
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
    <AuthShell
      brand={
        <AuthBrandPanel
          eyebrow="Welcome back"
          title="Find your place in Oman"
          description="Verified homes, vetted agents, and neighbourhoods you can trust — all in one calm place."
          bullets={[
            'Save searches and shortlist favourites',
            'Message agents directly, no noise',
            'Get alerted the moment a match appears',
          ]}
        />
      }
    >
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body gap-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold">Log in</h1>
            <p className="text-base-content/70">
              Welcome back. Access your saved searches and enquiries.
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error alert-soft">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
                  placeholder="you@example.com"
                  autoComplete="email"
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
              <legend className="fieldset-legend">Password</legend>
              <PasswordInput
                name="password"
                placeholder="••••••••"
                autoComplete="current-password"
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

            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading && <span className="loading loading-spinner loading-sm" />}
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <div className="divider">or</div>

          <div className="space-y-1 text-center text-sm">
            <p className="text-base-content/70">
              No account?{' '}
              <Link href="/register" className="link link-primary font-medium">
                Create one
              </Link>
            </p>
            <p>
              <Link href="/forgot-password" className="link link-primary">
                Forgot your password?
              </Link>
            </p>
          </div>
        </div>
      </div>
    </AuthShell>
  )
}
