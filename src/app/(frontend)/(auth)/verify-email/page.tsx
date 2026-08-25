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
    <div className="flex min-h-screen items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-0.5 font-display text-xl font-semibold tracking-tight">
          RealEstate<span className="text-primary opacity-70">.om</span>
        </Link>
        <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
          <div className="card-body items-center gap-4 text-center">
            <h1 className="font-display text-2xl font-semibold">Email verification</h1>
            {!token ? (
              <p className="text-error">Missing verification token.</p>
            ) : status === 'loading' ? (
              <span className="loading loading-spinner loading-md" />
            ) : status === 'ok' ? (
              <div role="status" className="alert alert-success alert-soft w-full">
                <span>Your email is verified. You can now use all account features.</span>
              </div>
            ) : (
              <p className="text-error">{message}</p>
            )}
            <Link href="/login" className="btn btn-primary btn-sm">
              Go to log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center p-6">
        <span className="loading loading-spinner loading-md" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  )
}
