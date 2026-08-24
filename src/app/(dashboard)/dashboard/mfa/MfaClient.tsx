'use client'

import { useState, useTransition, useEffect } from 'react'
import { mfaCodeSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import QRCode from 'qrcode'
import { FaShieldHalved, FaQrcode } from 'react-icons/fa6'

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
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [busy, start] = useTransition()

  const activeSecret = newSecret || secret
  const otpauthUrl = activeSecret
    ? `otpauth://totp/RealEstatePortal:User?secret=${activeSecret}&issuer=RealEstatePortal`
    : ''

  useEffect(() => {
    if (otpauthUrl) {
      QRCode.toDataURL(otpauthUrl, { width: 220, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
        .then((url) => setQrDataUrl(url))
        .catch(() => setQrDataUrl(''))
    }
  }, [otpauthUrl])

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
        setMsg('Secret generated. Scan the QR code below with your Authenticator app.')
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
        setMsg('Verified successfully. Redirecting to Control Center...')
        setTimeout(() => (window.location.href = '/dashboard/admin'), 800)
      } else {
        if (data.field) setFieldError(data.field, data.error ?? 'Verification failed')
        else setMsg(data.error ?? 'Verification failed')
      }
    })
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 md:py-12 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
            <FaShieldHalved className="text-[10px]" /> Security &amp; Compliance
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-base-content">
          Multi-Factor Authentication (MFA)
        </h1>
        <p className="text-sm text-base-content/70">
          Protect administrative and sensitive sessions using time-based one-time passwords (TOTP).
        </p>
      </div>

      <div className="card bg-base-100 border border-base-200 shadow-xl rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between p-4 bg-base-200/50 rounded-2xl">
          <span className="text-sm font-semibold text-base-content">MFA Status</span>
          <span className={`badge ${mfaEnabled ? 'badge-success text-white' : 'badge-warning'} font-semibold text-xs px-3 py-2`}>
            {mfaEnabled ? 'Enabled & Active' : 'Disabled'}
          </span>
        </div>

        {!mfaEnabled && !newSecret && !hasSecret && (
          <button className="btn btn-primary rounded-xl font-semibold w-full shadow-md" onClick={handleEnable} disabled={busy}>
            {busy ? 'Generating Secret…' : 'Enable MFA (Generate Secret & QR)'}
          </button>
        )}

        {(newSecret || (hasSecret && !mfaEnabled)) && (
          <div className="flex flex-col items-center gap-4 py-4 border-t border-base-200">
            <h3 className="font-display font-bold text-base text-base-content">Scan QR Code with Authenticator</h3>
            <p className="text-xs text-base-content/70 text-center max-w-md">
              Open Google Authenticator, Authy, or 1Password and scan the QR code below. Alternatively, you can copy the manual secret code.
            </p>

            {qrDataUrl ? (
              <div className="p-3 bg-white rounded-2xl border border-base-200 shadow-sm">
                <img src={qrDataUrl} alt="MFA QR Code" className="w-48 h-48 object-contain" />
              </div>
            ) : (
              <div className="w-48 h-48 bg-base-200 rounded-2xl flex items-center justify-center text-xs text-base-content/50">
                Loading QR Code...
              </div>
            )}

            <div className="form-control w-full mt-2">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/60">Manual Setup Secret</span>
              </label>
              <code className="bg-base-200/80 p-3 rounded-xl text-xs font-mono text-center break-all text-base-content">
                {activeSecret}
              </code>
            </div>
          </div>
        )}

        {(mfaEnabled || newSecret || hasSecret) && (
          <div className="flex flex-col gap-4 pt-4 border-t border-base-200">
            <div className="flex flex-col gap-1">
              <h3 className="font-display font-bold text-base text-base-content">Verify 6-Digit Code</h3>
              <p className="text-xs text-base-content/60">
                Enter the code generated by your authenticator app to complete verification.
              </p>
            </div>

            <div className="form-control w-full">
              <input
                className={`input input-bordered rounded-xl text-center text-xl tracking-widest font-mono ${err('_') ? 'input-error' : 'focus:border-primary'}`}
                inputMode="numeric"
                maxLength={6}
                value={code}
                placeholder="000000"
                aria-invalid={!!err('_')}
                onBlur={() => { touch('_'); revalidate('_') }}
                onChange={(e) => { setCode(e.target.value); revalidate('_') }}
              />
              <InlineError message={err('_')} />
            </div>

            <button
              className="btn btn-primary rounded-xl font-semibold w-full shadow-md"
              onClick={handleVerify}
              disabled={busy || code.length < 6}
            >
              {busy ? 'Verifying Code…' : 'Verify & Activate Session'}
            </button>
          </div>
        )}

        {msg && (
          <div className="alert alert-info text-xs rounded-2xl shadow-2xs">
            <span>{msg}</span>
          </div>
        )}
      </div>
    </div>
  )
}
