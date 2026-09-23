'use client'

import { useState, useTransition, useEffect } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import { makeMfaCodeSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import QRCode from 'qrcode'
import Link from 'next/link'
import Image from 'next/image'
import {
  FaShieldHalved,
  FaQrcode,
  FaKey,
  FaCopy,
  FaCheck,
  FaRotateRight,
  FaTrashCan,
  FaArrowRight,
  FaMobileScreenButton,
  FaCircleCheck,
  FaTriangleExclamation,
  FaLock,
} from 'react-icons/fa6'

export default function MfaClient({
  userEmail,
  mfaEnabled: initialMfaEnabled,
  initialSecret,
  isSessionVerified,
}: {
  userEmail: string
  mfaEnabled: boolean
  initialSecret: string
  isSessionVerified: boolean
}) {
  const locale = useLocale()
  const lpath = (p: string) => getLocalizedPath(locale, p)
  const [mfaEnabled, setMfaEnabled] = useState(initialMfaEnabled)
  const [activeSecret, setActiveSecret] = useState(initialSecret)
  const [isSettingUp, setIsSettingUp] = useState(!initialMfaEnabled)
  const [code, setCode] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [qrError, setQrError] = useState(false)
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [showConfirmReset, setShowConfirmReset] = useState(false)
  const [showConfirmDisable, setShowConfirmDisable] = useState(false)
  const [busy, start] = useTransition()

  // Generate the TOTP otpauth URL whenever activeSecret is present
  const otpauthUrl = activeSecret
    ? `otpauth://totp/RealEstatePortal:${encodeURIComponent(userEmail || 'Admin')}?secret=${activeSecret}&issuer=RealEstatePortal`
    : ''

  // Automatically render QR Code from otpauth URL
  useEffect(() => {
    let isMounted = true
    if (otpauthUrl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQrError(false)
      QRCode.toDataURL(otpauthUrl, {
        width: 260,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      })
        .then((url) => {
          if (isMounted) setQrDataUrl(url)
        })
        .catch((err) => {
          console.error('QR Code generation error:', err)
          if (isMounted) setQrError(true)
        })
    } else {
      setQrDataUrl('')
    }
    return () => {
      isMounted = false
    }
  }, [otpauthUrl])

  // If in setup mode but no secret exists yet, auto-fetch one
  useEffect(() => {
    if (isSettingUp && !activeSecret) {
      handleGenerateSecret()
    }
  }, [isSettingUp, activeSecret])

  const tValidation = useTranslations('validation')
  const getValues = () => code
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeMfaCodeSchema(tValidation),
    getValues,
  )

  const handleCopySecret = async () => {
    if (!activeSecret) return
    try {
      await navigator.clipboard.writeText(activeSecret)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback
    }
  }

  // Generate / Regenerate a fresh secret & QR code
  function handleGenerateSecret() {
    setFeedback(null)
    start(async () => {
      try {
        const res = await fetch(lpath('/dashboard/admin/mfa/enable'), { method: 'POST' })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.secret) {
          setActiveSecret(data.secret)
          setIsSettingUp(true)
          setCode('')
          setShowConfirmReset(false)
          setFeedback({
            type: 'info',
            text: 'Fresh 2FA key and QR code generated. Scan it with your authenticator app below.',
          })
        } else {
          setFeedback({ type: 'error', text: data.error ?? 'Could not generate setup key.' })
        }
      } catch {
        setFeedback({ type: 'error', text: 'Network error while generating key. Please try again.' })
      }
    })
  }

  // Verify the 6-digit TOTP code
  const handleVerify = () => {
    const parsed = validateAll()
    if (parsed.errors) return
    setFeedback(null)
    start(async () => {
      try {
        const res = await fetch(lpath('/dashboard/mfa/verify'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: parsed.data, enrollment: isSettingUp }),
        })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.ok) {
          setMfaEnabled(true)
          setActiveSecret('')
          setIsSettingUp(false)
          setFeedback({
            type: 'success',
            text: 'Two-Factor Authentication verified successfully! Redirecting to Control Center...',
          })
          setTimeout(() => {
            window.location.href = lpath('/dashboard/admin')
          }, 1200)
        } else {
          if (data.field) setFieldError(data.field, data.error ?? 'Invalid verification code')
          setFeedback({
            type: 'error',
            text: data.error ?? 'Invalid 6-digit code. Please verify the code in your app and try again.',
          })
        }
      } catch {
        setFeedback({ type: 'error', text: 'Verification request failed. Please try again.' })
      }
    })
  }

  // Completely reset / disable 2FA
  const handleResetOrDisable = () => {
    setFeedback(null)
    start(async () => {
      try {
        const res = await fetch(lpath('/dashboard/admin/mfa/reset'), { method: 'POST' })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.ok) {
          setMfaEnabled(false)
          setActiveSecret('')
          setIsSettingUp(false)
          setCode('')
          setShowConfirmReset(false)
          setShowConfirmDisable(false)
          setFeedback({
            type: 'success',
            text: 'Two-Factor Authentication has been reset. Your account is now in standard security mode.',
          })
        } else {
          setFeedback({ type: 'error', text: data.error ?? 'Could not reset 2FA.' })
        }
      } catch {
        setFeedback({ type: 'error', text: 'Reset request failed. Please try again.' })
      }
    })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
            <FaShieldHalved className="text-[10px]" /> Security &amp; Access
          </span>
          {mfaEnabled ? (
            <span className="badge badge-sm text-success text-white text-[11px] font-semibold gap-1">
              <FaCircleCheck className="text-[10px]" /> 2FA Active
            </span>
          ) : (
            <span className="badge badge-sm text-warning text-[11px] font-semibold">
              2FA Not Configured
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-base-content tracking-tight">
          Two-Factor Authentication (2FA / MFA)
        </h1>
        <p className="text-sm text-base-content/70 leading-relaxed">
          Add an extra layer of security to your administrator account. In addition to your password, you will use a time-based one-time code (TOTP) from an authenticator app.
        </p>
      </div>

      {/* 2. Feedback Alert */}
      {feedback && (
        <div
          className={`alert text-xs rounded-2xl shadow-xs flex items-center gap-3 ${feedback.type === 'success'
            ? 'alert-success text-white'
            : feedback.type === 'error'
              ? 'alert-error text-white'
              : 'alert-info'
            }`}
        >
          {feedback.type === 'success' && <FaCircleCheck className="text-base flex-shrink-0" />}
          {feedback.type === 'error' && <FaTriangleExclamation className="text-base flex-shrink-0" />}
          {feedback.type === 'info' && <FaShieldHalved className="text-base flex-shrink-0" />}
          <span className="font-medium">{feedback.text}</span>
        </div>
      )}

      {/* 3. Main Status Card */}
      <div className="card bg-base-100 border border-base-200 shadow-soft rounded-xl p-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-base-200">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <FaLock className="text-xl" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-base-content/60 uppercase tracking-wider">
                Authentication Status
              </span>
              <span className="text-base font-bold font-display text-base-content">
                {mfaEnabled ? 'Protected with Authenticator App' : 'Standard Password Only'}
              </span>
              {mfaEnabled && isSessionVerified && (
                <span className="text-xs text-success font-medium flex items-center gap-1 mt-0.5">
                  ✓ Current session is verified
                </span>
              )}
            </div>
          </div>

          {/* Top Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {!mfaEnabled && !isSettingUp && (
              <button
                className="btn btn-primary btn-sm rounded-xl font-semibold gap-1.5 shadow-xs"
                onClick={() => {
                  setIsSettingUp(true)
                  if (!activeSecret) handleGenerateSecret()
                }}
                disabled={busy}
              >
                <FaShieldHalved className="text-xs" />
                <span>{busy ? 'Setting up…' : 'Set Up 2FA Now'}</span>
              </button>
            )}

            {mfaEnabled && !isSettingUp && (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-sm rounded-xl text-xs font-semibold gap-1.5"
                  onClick={() => setShowConfirmReset(true)}
                  disabled={busy}
                >
                  <FaRotateRight className="text-xs" />
                  <span>Reset / New Code</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm text-error rounded-xl text-xs font-semibold gap-1.5"
                  onClick={() => setShowConfirmDisable(true)}
                  disabled={busy}
                >
                  <FaTrashCan className="text-xs" />
                  <span>Disable</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4. Reset Confirmation Modal / Prompt */}
        {showConfirmReset && (
          <div className="p-5 rounded-2xl bg-warning/10 border border-warning/30 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-warning-content font-bold text-sm">
              <FaTriangleExclamation />
              <span>Reset Two-Factor Authentication?</span>
            </div>
            <p className="text-xs text-base-content/80 leading-relaxed">
              This will generate a brand new secret key and QR code. You will need to scan the new code into your authenticator app (e.g. Google Authenticator) and verify a new 6-digit code.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                className="btn btn-warning btn-sm rounded-xl font-semibold text-xs gap-1.5"
                onClick={handleGenerateSecret}
                disabled={busy}
              >
                <FaRotateRight />
                <span>{busy ? 'Resetting…' : 'Yes, Generate New Key & QR'}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm rounded-xl font-semibold text-xs"
                onClick={() => setShowConfirmReset(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* 5. Disable Confirmation Modal / Prompt */}
        {showConfirmDisable && (
          <div className="p-5 rounded-2xl bg-error/10 border border-error/30 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-error font-bold text-sm">
              <FaTriangleExclamation />
              <span>Disable Two-Factor Authentication?</span>
            </div>
            <p className="text-xs text-base-content/80 leading-relaxed">
              Disabling 2FA reduces your account security. Anyone with your password will be able to access your administrator dashboard without entering a secondary code.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                className="btn btn-error btn-sm text-white rounded-xl font-semibold text-xs gap-1.5"
                onClick={handleResetOrDisable}
                disabled={busy}
              >
                <FaTrashCan />
                <span>{busy ? 'Disabling…' : 'Yes, Disable 2FA'}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm rounded-xl font-semibold text-xs"
                onClick={() => setShowConfirmDisable(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* 6. Step-by-Step Setup Wizard (When in setup mode) */}
        {isSettingUp && (
          <div className="flex flex-col gap-6 pt-2">
            {/* Step 1: Apps */}
            <div className="flex flex-col gap-2.5">
              <h2 className="text-base font-bold font-display text-base-content flex items-center gap-2">
                <span className="w-6 h-6 bg-primary text-white text-xs flex items-center justify-center font-mono font-bold">
                  1
                </span>
                <span>Get an Authenticator App</span>
              </h2>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 flex flex-col gap-2.5">
                <p className="text-xs text-base-content/70">
                  Install any free TOTP authenticator app on your smartphone if you don&apos;t have one already:
                </p>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="badge-outline border-base-300 py-2.5 px-3 rounded-xl gap-1.5 bg-base-100">
                    Google Authenticator
                  </span>
                  <span className="badge-outline border-base-300 py-2.5 px-3 rounded-xl gap-1.5 bg-base-100">
                    Apple Passwords / iOS
                  </span>
                  <span className="badge-outline border-base-300 py-2.5 px-3 rounded-xl gap-1.5 bg-base-100">
                    Microsoft Authenticator
                  </span>
                  <span className="badge-outline border-base-300 py-2.5 px-3 rounded-xl gap-1.5 bg-base-100">
                    1Password / Authy
                  </span>
                </div>
              </div>
            </div>

            {/* Step 2: Scan QR or Copy Key */}
            <div className="flex flex-col gap-3">
              <h2 className="text-base font-bold font-display text-base-content flex items-center gap-2">
                <span className="w-6 h-6 bg-primary text-white text-xs flex items-center justify-center font-mono font-bold">
                  2
                </span>
                <span>Scan QR Code or Enter Manual Key</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center p-5 rounded-2xl bg-base-200/40 border border-base-200">
                {/* QR Code Container */}
                <div className="sm:col-span-5 flex flex-col items-center justify-center">
                  <div className="p-3 bg-white rounded-2xl border border-base-300 shadow-sm flex items-center justify-center min-w-[190px] min-h-[190px]">
                    {qrDataUrl ? (
                      <Image src={qrDataUrl} alt="2FA QR Code" width={176} height={176} unoptimized className="w-44 h-44 object-contain" />
                    ) : qrError ? (
                      <div className="w-44 h-44 flex flex-col items-center justify-center text-xs text-error gap-2 text-center p-2">
                        <FaTriangleExclamation className="text-xl" />
                        <span>Could not render QR code</span>
                        <button
                          type="button"
                          className="btn btn-xs btn-outline rounded-lg mt-1"
                          onClick={handleGenerateSecret}
                        >
                          Retry
                        </button>
                      </div>
                    ) : (
                      <div className="w-44 h-44 flex flex-col items-center justify-center text-xs text-base-content/50 gap-2">
                        <span className="loading loading-spinner loading-md text-primary"></span>
                        <span>Generating QR Code…</span>
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-base-content/50 mt-2 font-medium">
                    Point your camera or scanner app here
                  </span>
                </div>

                {/* Manual Key info */}
                <div className="sm:col-span-7 flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                      Manual Setup Key
                    </span>
                    <p className="text-xs text-base-content/70">
                      If you cannot scan the QR code, manually add an account in your app and paste this secret key:
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-base-100 p-3 rounded-xl text-xs font-mono font-bold tracking-wider text-primary border border-base-200 break-all select-all">
                      {activeSecret || 'GENERATING KEY…'}
                    </code>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm rounded-xl gap-1.5 font-semibold text-xs px-3"
                      onClick={handleCopySecret}
                      disabled={!activeSecret}
                    >
                      {copied ? (
                        <>
                          <FaCheck className="text-success" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <FaCopy />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-[11px] text-base-content/50">
                    Account: <strong className="text-base-content/80">{userEmail}</strong> • Issuer:{' '}
                    <strong className="text-base-content/80">RealEstatePortal</strong>
                  </div>

                  {!activeSecret && (
                    <button
                      type="button"
                      className="btn btn-primary btn-xs rounded-lg self-start mt-1"
                      onClick={handleGenerateSecret}
                      disabled={busy}
                    >
                      Generate Key Now
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Step 3: Verification */}
            <div className="flex flex-col gap-3 pt-2">
              <h2 className="text-base font-bold font-display text-base-content flex items-center gap-2">
                <span className="w-6 h-6 bg-primary text-white text-xs flex items-center justify-center font-mono font-bold">
                  3
                </span>
                <span>Enter 6-Digit Code to Confirm</span>
              </h2>

              <p className="text-xs text-base-content/70">
                Enter the 6-digit code currently shown in your authenticator app to complete setup and activate 2FA.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="form-control w-full sm:w-64">
                  <input
                    type="text"
                    className={`input input-bordered rounded-xl text-center text-xl tracking-widest font-mono font-bold ${err('_') ? 'input-error' : 'focus:border-primary'
                      }`}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    placeholder="000000"
                    aria-invalid={!!err('_')}
                    onBlur={() => {
                      touch('_')
                      revalidate('_')
                    }}
                    onChange={(e) => {
                      setCode(e.target.value.replace(/\D/g, ''))
                      revalidate('_')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && code.length === 6) {
                        handleVerify()
                      }
                    }}
                  />
                  <InlineError message={err('_')} />
                </div>

                <button
                  type="button"
                  className="btn btn-primary rounded-xl font-semibold w-full sm:w-auto px-6 shadow-md gap-2"
                  onClick={handleVerify}
                  disabled={busy || code.length < 6}
                >
                  <FaCheck />
                  <span>{busy ? 'Verifying…' : 'Verify & Activate 2FA'}</span>
                </button>

                {mfaEnabled && (
                  <button
                    type="button"
                    className="btn btn-ghost rounded-xl text-xs font-semibold w-full sm:w-auto"
                    onClick={() => {
                      setIsSettingUp(false)
                      setActiveSecret(initialSecret)
                      setCode('')
                    }}
                    disabled={busy}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 7. If 2FA is already active and not currently in setup mode */}
        {!isSettingUp && mfaEnabled && (
          <div className="flex flex-col gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 flex items-start gap-3">
              <FaShieldHalved className="text-primary text-base mt-0.5 flex-shrink-0" />
              <div className="flex flex-col gap-1">
                <h3 className="font-bold text-xs uppercase tracking-wider text-base-content">
                  Two-Factor Security is Enforced
                </h3>
                <p className="text-xs text-base-content/70 leading-relaxed">
                  Your administrator sessions are protected by time-based one-time passwords. If you replace your phone or need to transfer your authenticator to a new device, click <strong>&quot;Reset / New Code&quot;</strong> above.
                </p>
              </div>
            </div>

            {/* Quick Session Verification if needed */}
            {!isSessionVerified && (
              <div className="flex flex-col gap-3 p-4 rounded-2xl bg-primary/5 border border-primary/20">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold font-display text-base-content">
                    Unlock Current Session
                  </span>
                  <span className="text-xs text-base-content/60">
                    Enter your authenticator code to access protected admin areas for this browser session.
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    className="input input-bordered rounded-xl text-center text-lg tracking-widest font-mono font-bold w-full sm:w-48"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    placeholder="000000"
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && code.length === 6) handleVerify()
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary rounded-xl font-semibold btn-sm w-full sm:w-auto px-5"
                    onClick={handleVerify}
                    disabled={busy || code.length < 6}
                  >
                    <span>{busy ? 'Unlocking…' : 'Unlock Session'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 8. Back Link */}
      <div className="flex items-center justify-between text-xs text-base-content/60 px-1">
        <Link href={lpath("/dashboard/admin")} className="hover:text-primary transition-colors flex items-center gap-1.5">
          ← Back to Control Center
        </Link>
        <span>Security Standard: RFC 6238 TOTP</span>
      </div>
    </div>
  )
}
