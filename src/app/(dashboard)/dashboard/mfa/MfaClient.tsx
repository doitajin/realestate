'use client'

import { useState, useTransition } from 'react'
import { mfaCodeSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export default function MfaClient({
  mfaEnabled,
  hasSecret,
  secret,
}: {
  mfaEnabled: boolean
  hasSecret: boolean
  secret: string
}) {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [newSecret, setNewSecret] = useState('')
  const [busy, start] = useTransition()

  const getValues = () => code
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    mfaCodeSchema,
    getValues,
  )

  async function handleEnable() {
    start(async () => {
      const res = await fetch('/dashboard/admin/mfa/enable', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.secret) {
        setNewSecret(data.secret)
        setMsg('Secret generated. Scan it, then verify with a code.')
      } else {
        setMsg(data.error ?? 'Could not enable MFA')
      }
    })
  }

  async function handleVerify() {
    const parsed = validateAll()
    if (parsed.errors) return
    start(async () => {
      const res = await fetch('/dashboard/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: parsed.data }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) {
        setMsg('Verified. MFA active for this session.')
        setTimeout(() => (window.location.href = '/dashboard/admin'), 800)
      } else {
        if (data.field) setFieldError(data.field, data.error ?? 'Verification failed')
        else setMsg(data.error ?? 'Verification failed')
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="alert alert-info text-sm">
        Status: <strong className="ml-1">{mfaEnabled ? 'Enabled' : 'Disabled'}</strong>
      </div>

      {!mfaEnabled && (
        <button className="btn btn-primary" onClick={handleEnable} disabled={busy}>
          {busy ? 'Generating…' : 'Enable MFA (generate secret)'}
        </button>
      )}

      {(newSecret || (hasSecret && !mfaEnabled)) && (
        <div className="form-control">
          <label className="label">
            <span className="label-text">TOTP Secret</span>
          </label>
          <code className="bg-base-200 p-2 rounded text-sm break-all">{newSecret || secret}</code>
          <span className="text-xs opacity-60 mt-1">
            Enter this into Google Authenticator / Authy. It is shown once.
          </span>
        </div>
      )}

      {mfaEnabled && (
        <div className="form-control gap-2">
          <label className="label">
            <span className="label-text">Enter 6-digit code</span>
          </label>
          <input
            className="input input-bordered"
            inputMode="numeric"
            maxLength={6}
            value={code}
            placeholder="123456"
            aria-invalid={!!err('_')}
            onBlur={() => { touch('_'); revalidate('_') }}
            onChange={(e) => { setCode(e.target.value); revalidate('_') }}
          />
          <InlineError message={err('_')} />
          <button className="btn btn-secondary" onClick={handleVerify} disabled={busy || code.length < 6}>
            {busy ? 'Verifying…' : 'Verify & Activate'}
          </button>
        </div>
      )}

      {msg && <p className="text-sm">{msg}</p>}
    </div>
  )
}
