'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { registerSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export default function RegisterPage() {
  const router = useRouter()
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const formData = new FormData(e.currentTarget)
    const parsed = parseForm(registerSchema, {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone') ?? '',
      password: formData.get('password'),
    })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    const { name, email, phone, password } = parsed.data
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone: phone ?? '' }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.message || 'Could not create account.')
        return
      }
      // Auto-login after registration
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
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Create account</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Full name</span>
          <input name="name" className="input input-bordered" aria-invalid={!!fieldError(errors, 'name')} />
          {fieldError(errors, 'name') && (
            <span className="text-error text-xs mt-1" id="err-name">{fieldError(errors, 'name')}</span>
          )}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input name="email" type="email" className="input input-bordered" aria-invalid={!!fieldError(errors, 'email')} />
          {fieldError(errors, 'email') && (
            <span className="text-error text-xs mt-1">{fieldError(errors, 'email')}</span>
          )}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Phone</span>
          <input name="phone" className="input input-bordered" aria-invalid={!!fieldError(errors, 'phone')} />
          {fieldError(errors, 'phone') && (
            <span className="text-error text-xs mt-1">{fieldError(errors, 'phone')}</span>
          )}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Password</span>
          <input name="password" type="password" className="input input-bordered" minLength={8} aria-invalid={!!fieldError(errors, 'password')} />
          {fieldError(errors, 'password') && (
            <span className="text-error text-xs mt-1">{fieldError(errors, 'password')}</span>
          )}
        </label>
        {serverError && <p className="text-error text-sm">{serverError}</p>}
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
