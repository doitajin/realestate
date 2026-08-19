'use client'
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

function ResetPasswordForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = parseForm(resetPasswordSchema, { token, password, confirm })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: parsed.data.password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.message || 'Could not reset password.')
        return
      }
      setDone(true)
      setTimeout(() => router.push('/login'), 1500)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
        <h1>Reset password</h1>
        <p className="text-warning text-sm">Missing or invalid reset token.</p>
        <p className="muted mt-3">
          <Link href="/forgot-password">Request a new link</Link>
        </p>
      </div>
    )
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Reset password</h1>
      {done ? (
        <div className="alert alert-success">
          <span>Password updated. Redirecting to log in…</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">New password</span>
            <input
              name="password"
              type="password"
              className="input input-bordered"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!fieldError(errors, 'password')}
            />
            {fieldError(errors, 'password') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'password')}</span>
            )}
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Confirm password</span>
            <input
              name="confirm"
              type="password"
              className="input input-bordered"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={!!fieldError(errors, 'confirm')}
            />
            {fieldError(errors, 'confirm') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'confirm')}</span>
            )}
          </label>
          {serverError && <p className="text-error text-sm">{serverError}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto p-6">Loading…</div>}>
      <ResetPasswordForm />
    </Suspense>
  )
}
