'use client'
import { useState } from 'react'
import Link from 'next/link'
import { forgotPasswordSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = parseForm(forgotPasswordSchema, { email })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.data.email }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.message || 'Could not send reset email.')
        return
      }
      setDone(true)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Forgot password</h1>
      {done ? (
        <div className="alert alert-success">
          <span>If an account exists for {email}, a reset link has been sent.</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
          <p className="muted">Enter your account email and we&apos;ll send a reset link.</p>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Email</span>
            <input
              name="email"
              type="email"
              className="input input-bordered"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!fieldError(errors, 'email')}
            />
            {fieldError(errors, 'email') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'email')}</span>
            )}
          </label>
          {serverError && <p className="text-error text-sm">{serverError}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="muted mt-3">
        <Link href="/login">Back to log in</Link>
      </p>
    </div>
  )
}
