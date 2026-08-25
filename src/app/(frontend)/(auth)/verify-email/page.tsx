'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function VerifyEmailContent() {
  const params = useSearchParams()
  const token = params.get('token') ?? ''
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) return
    let active = true
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (!active) return
        if (res.ok) {
          setStatus('ok')
        } else {
          const data = await res.json().catch(() => ({}))
          setStatus('error')
          setMessage(data?.error || 'Verification failed.')
        }
      })
      .catch(() => {
        if (!active) return
        setStatus('error')
        setMessage('Something went wrong. Please try again.')
      })
    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6 text-center">
      <h1>Email verification</h1>
      {!token ? (
        <p className="text-error">Missing verification token.</p>
      ) : status === 'loading' ? (
        <span className="loading loading-spinner loading-md" />
      ) : status === 'ok' ? (
        <div className="alert alert-success">
          <span>Your email is verified. You can now use all account features.</span>
        </div>
      ) : (
        <p className="text-error">{message}</p>
      )}
      <p className="muted mt-4">
        <Link href="/login" className="btn btn-primary btn-sm">
          Go to log in
        </Link>
      </p>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto p-6">Loading…</div>}>
      <VerifyEmailContent />
    </Suspense>
  )
}
