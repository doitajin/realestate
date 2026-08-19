'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export default function RegisterPage() {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return {
      name: (fd.get('name') as string) ?? '',
      email: (fd.get('email') as string) ?? '',
      phone: (fd.get('phone') as string) ?? '',
      password: (fd.get('password') as string) ?? '',
    }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(registerSchema, getValues)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    const { name, email, phone, password } = parsed.data
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone: phone ?? '' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Could not create account.')
        else setServerError('_', data?.message || 'Could not create account.')
        return
      }
      const loginRes = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      if (loginRes.ok) {
        router.push('/dashboard')
        router.refresh()
      } else {
        router.push('/login')
      }
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Create account</h1>
      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Full name</span>
          <input
            name="name"
            className="input input-bordered"
            aria-invalid={!!err('name')}
            onBlur={() => { touch('name'); revalidate('name') }}
            onChange={() => revalidate('name')}
          />
          <InlineError message={err('name')} />
        </label>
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
          <span className="label-text mb-1 font-semibold">Phone</span>
          <input
            name="phone"
            className="input input-bordered"
            aria-invalid={!!err('phone')}
            onBlur={() => { touch('phone'); revalidate('phone') }}
            onChange={() => revalidate('phone')}
          />
          <InlineError message={err('phone')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Password</span>
          <input
            name="password"
            type="password"
            className="input input-bordered"
            minLength={8}
            aria-invalid={!!err('password')}
            onBlur={() => { touch('password'); revalidate('password') }}
            onChange={() => revalidate('password')}
          />
          <InlineError message={err('password')} />
        </label>
        <InlineError message={err('_')} />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating…' : 'Sign up'}
        </button>
      </form>
      <p className="muted mt-3">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </div>
  )
}
