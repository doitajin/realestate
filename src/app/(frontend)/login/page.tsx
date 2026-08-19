'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loginSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export default function LoginPage() {
  const router = useRouter()
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const formData = new FormData(e.currentTarget)
    const parsed = parseForm(loginSchema, {
      email: formData.get('email'),
      password: formData.get('password'),
    })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    const { email, password } = parsed.data
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.message || 'Invalid email or password.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Log in</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input name="email" type="email" className="input input-bordered" aria-invalid={!!fieldError(errors, 'email')} />
          {fieldError(errors, 'email') && (
            <span className="text-error text-xs mt-1">{fieldError(errors, 'email')}</span>
          )}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Password</span>
          <input name="password" type="password" className="input input-bordered" aria-invalid={!!fieldError(errors, 'password')} />
          {fieldError(errors, 'password') && (
            <span className="text-error text-xs mt-1">{fieldError(errors, 'password')}</span>
          )}
        </label>
        {serverError && <p className="text-error text-sm">{serverError}</p>}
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
