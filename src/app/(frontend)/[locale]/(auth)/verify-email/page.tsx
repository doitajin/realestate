'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { AuthShell } from '@/components/auth/AuthShell'
import { useTranslations } from 'next-intl'

function VerifyEmailContent() {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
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
          setMessage(data?.error || t('errorBody'))
        }
      })
      .catch(() => {
        if (!active) return
        setStatus('error')
        setMessage(tCommon('tryAgain'))
      })
    return () => {
      active = false
    }
  }, [token, t, tCommon])

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="card-body items-center gap-4 text-center">
        <h1 className="font-display text-2xl font-semibold">{t('verifyEmailTitle')}</h1>
        {!token ? (
          <p className="text-error">Missing verification token.</p>
        ) : status === 'loading' ? (
          <span className="loading loading-spinner loading-md" />
        ) : status === 'ok' ? (
          <div role="status" className="alert alert-success alert-soft w-full">
            <span>{t('verifyEmailBody')}</span>
          </div>
        ) : (
          <p className="text-error">{message}</p>
        )}
        <Link href="/login" className="btn btn-primary btn-sm">
          {t('signInCta')}
        </Link>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <span className="loading loading-spinner loading-md" />
        </div>
      }
    >
      <AuthShell>
        <VerifyEmailContent />
      </AuthShell>
    </Suspense>
  )
}