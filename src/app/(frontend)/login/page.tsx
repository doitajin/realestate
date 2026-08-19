'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loginSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export default function LoginPage() {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return {
      email: (fd.get('email') as string) ?? '',
      password: (fd.get('password') as string) ?? '',
    }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(loginSchema, getValues)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    const { email, password } = parsed.data
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Invalid email or password.')
        else setServerError('_', data?.message || 'Invalid email or password.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Log in</h1>
      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input
            name="email"
            type="email"
            className="input input-bordered"
            aria-invalid={!!err('email')}
            onBlur={() => { touch('email'); revalidate('email') }}
            onChange={() => revalidate('email')}
          />
          <InlineError message={err('email')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Password</span>
          <input
            name="password"
            type="password"
            className="input input-bordered"
            aria-invalid={!!err('password')}
            onBlur={() => { touch('password'); revalidate('password') }}
            onChange={() => revalidate('password')}
          />
          <InlineError message={err('password')} />
        </label>
        <InlineError message={err('_')} />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted mt-3">
        No account? <Link href="/register">Create one</Link>
      </p>
      <p className="muted mt-1">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
    </div>
  )
}
