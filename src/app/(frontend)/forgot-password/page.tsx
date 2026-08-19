'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { forgotPasswordSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export default function ForgotPasswordPage() {
  const formRef = useRef<HTMLFormElement>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => {
    const fd = new FormData(formRef.current!)
    return { email: (fd.get('email') as string) ?? '' }
  }
  const { err, validateAll, touch, revalidate, setServerError } = useInlineForm(
    forgotPasswordSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.data.email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setServerError(data.field, data.error ?? 'Could not send reset email.')
        else setServerError('_', data?.message || 'Could not send reset email.')
        return
      }
      setDone(true)
    } catch {
      setServerError('_', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Forgot password</h1>
      {done ? (
        <div className="alert alert-success">
          <span>If an account exists for this email, a reset link has been sent.</span>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
          <p className="muted">Enter your account email and we&apos;ll send a reset link.</p>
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
          <InlineError message={err('_')} />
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
