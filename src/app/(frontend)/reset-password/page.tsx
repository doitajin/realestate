'use client'
import { useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { resetPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

function ResetPasswordForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return {
      token,
      password: (fd.get('password') as string) ?? '',
      confirm: (fd.get('confirm') as string) ?? '',
    }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    resetPasswordSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/users/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: parsed.data.password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Could not reset password.')
        else setServerError('_', data?.message || 'Could not reset password.')
        return
      }
      setDone(true)
      setTimeout(() => router.push('/login'), 1500)
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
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
        <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">New password</span>
            <input
              name="password"
              type="password"
              className="input input-bordered"
              required
              minLength={8}
              aria-invalid={!!err('password')}
              onBlur={() => { touch('password'); revalidate('password') }}
              onChange={() => revalidate('password')}
            />
            <InlineError message={err('password')} />
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Confirm password</span>
            <input
              name="confirm"
              type="password"
              className="input input-bordered"
              required
              minLength={8}
              aria-invalid={!!err('confirm')}
              onBlur={() => { touch('confirm'); revalidate('confirm') }}
              onChange={() => revalidate('confirm')}
            />
            <InlineError message={err('confirm')} />
          </label>
          <InlineError message={err('_')} />
          <button type="submit" className="btn btn-primary sm:col-span-2" disabled={loading}>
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
