'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.4 3.4M6.6 6.6A18 18 0 0 0 2 11s3.5 7 10 7a9 0 0 0 3.4-.66" />
      <path d="m3 3 18 18" />
    </svg>
  )

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 4 4 10-10" />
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
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-primary text-primary-content lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute inset-0 opacity-20 [background:radial-gradient(60%_50%_at_80%_0%,white,transparent),radial-gradient(50%_40%_at_0%_100%,white,transparent)]" />
        <div className="relative">
          <span className="font-display text-2xl font-semibold tracking-tight">
            RealEstate<span className="opacity-70">.om</span>
          </span>
        </div>

        <div className="relative space-y-6">
          <div className="space-y-3">
            <span className="inline-flex rounded-full bg-primary-content/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              Get started
            </span>
            <h2 className="font-display text-3xl font-semibold leading-tight xl:text-4xl">
              Join RealEstate.om
            </h2>
            <p className="max-w-md text-primary-content/80">
              Create an account to shortlist homes, track enquiries, and move in with confidence.
            </p>
          </div>

          <ul className="space-y-3">
            {[
              'Save searches and favourite listings',
              'Enquire with vetted agents directly',
              'Get alerts the moment a match appears',
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-content/20">
                  <CheckIcon />
                </span>
                <span className="text-primary-content/90">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <span className="badge badge-soft badge-primary border-primary-content/20 bg-primary-content/10 text-primary-content">
            🏛️ Oman Real Estate Regulatory Standard
          </span>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-screen items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <span className="font-display text-xl font-semibold tracking-tight">
              RealEstate<span className="text-primary opacity-70">.om</span>
            </span>
          </div>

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
                        onChange={(e) => { setValues(s => ({ ...s, name: e.target.value })); revalidate('name') }}
                        onBlur={() => { touch('name'); revalidate('name') }}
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
                        onChange={(e) => { setValues(s => ({ ...s, email: e.target.value })); revalidate('email') }}
                        onBlur={() => { touch('email'); revalidate('email') }}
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
                        onChange={(e) => { setValues(s => ({ ...s, phone: e.target.value })); revalidate('phone') }}
                        onBlur={() => { touch('phone'); revalidate('phone') }}
                        aria-invalid={!!err('phone')}
                      />
                    </label>
                    {err('phone') && <p className="label text-error">{err('phone')}</p>}
                  </fieldset>

                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">Password</legend>
                    <label className={`input w-full ${err('password') ? 'input-error' : ''}`}>
                      <input
                        name="password"
                        type={showPw ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="8+ characters"
                        value={values.password}
                        onChange={(e) => { setValues(s => ({ ...s, password: e.target.value })); revalidate('password') }}
                        onBlur={() => { touch('password'); revalidate('password') }}
                        aria-invalid={!!err('password')}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-square opacity-70"
                        onClick={() => setShowPw((s) => !s)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        aria-pressed={showPw}
                      >
                        <EyeIcon open={showPw} />
                      </button>
                    </label>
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
        </div>
      </main>
    </div>
  )
}
