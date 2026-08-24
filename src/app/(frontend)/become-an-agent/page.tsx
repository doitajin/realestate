'use client'
import { useState } from 'react'
import Link from 'next/link'
import { becomeAgentSchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import { FaUserTie, FaShieldHalved, FaCheck, FaArrowLeft } from 'react-icons/fa6'

export default function BecomeAnAgentPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    licenseNumber: '',
    agency: '',
    experienceYears: '',
    location: '',
    bio: '',
    password: '',
    confirm: '',
  })
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => ({ ...form, agreeToTerms })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } =
    useInlineForm(becomeAgentSchema, getValues)

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      revalidate(key)
    }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    try {
      const res = await fetch('/api/agent-applications/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          experienceYears:
            parsed.data.experienceYears == null
              ? undefined
              : Number(parsed.data.experienceYears),
          agreeToTerms: true,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field)
          setFieldError(data.field, data.error ?? 'Could not submit your application.')
        else setServerError(data?.error || 'Could not submit your application.')
        return
      }
      setSuccess(true)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 md:py-24">
        <div className="card bg-base-100 border border-base-200 shadow-xl rounded-3xl p-8 sm:p-10 text-center flex flex-col items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-success/10 text-success flex items-center justify-center text-4xl shadow-xs">
            <FaCheck />
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-base-content">
              Application Received
            </h1>
            <p className="text-sm sm:text-base text-base-content/70 leading-relaxed">
              Thank you for applying to join our verified real estate advisory network. Your account has been created and is now awaiting admin approval. Once approved, you can log in with your email and password to manage listings.
            </p>
          </div>
          <Link
            href="/"
            className="btn btn-primary rounded-xl px-8 font-semibold shadow-md mt-2"
          >
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  const field = (name: string) => err(name)

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12 flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav className="breadcrumbs text-xs text-base-content/70" aria-label="Breadcrumb">
        <ul>
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
          </li>
          <li>
            <Link href="/agents" className="hover:text-primary transition-colors">
              Agents
            </Link>
          </li>
          <li className="font-semibold text-base-content">Become an Agent</li>
        </ul>
      </nav>

      {/* Header */}
      <div className="flex flex-col gap-3 pb-6 border-b border-base-200">
        <div className="flex items-center gap-2">
          <span className="badge badge-sm badge-outline text-xs font-semibold text-primary gap-1">
            <FaShieldHalved className="text-[10px]" /> Professional Partnership
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-base-content tracking-tight">
          Join Our Advisory Network
        </h1>
        <p className="text-base text-base-content/70 leading-relaxed max-w-2xl">
          Expand your portfolio, connect with qualified buyers and investors, and showcase luxury listings across Oman.
        </p>
      </div>

      {serverError && (
        <div className="alert alert-error text-sm rounded-2xl shadow-xs" role="alert">
          <span>{serverError}</span>
        </div>
      )}

      {/* Form Card */}
      <div className="card bg-base-100 border border-base-200 shadow-xl rounded-3xl p-6 sm:p-10">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Full Name */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Full Name <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="e.g. Mohammed Al-Harthy"
                className={`input input-bordered rounded-xl w-full text-sm ${field('fullName') ? 'input-error' : 'focus:border-primary'}`}
                value={form.fullName}
                onChange={set('fullName')}
                onBlur={() => {
                  touch('fullName')
                  revalidate('fullName')
                }}
                required
              />
              <InlineError message={field('fullName')} />
            </div>

            {/* Email */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Professional Email <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="email"
                placeholder="mohammed@realestate.om"
                className={`input input-bordered rounded-xl w-full text-sm ${field('email') ? 'input-error' : 'focus:border-primary'}`}
                value={form.email}
                onChange={set('email')}
                onBlur={() => {
                  touch('email')
                  revalidate('email')
                }}
                required
              />
              <InlineError message={field('email')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Phone */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Phone Number
                </span>
              </label>
              <input
                type="tel"
                placeholder="+968 9123 4567"
                className={`input input-bordered rounded-xl w-full text-sm ${field('phone') ? 'input-error' : 'focus:border-primary'}`}
                value={form.phone}
                onChange={set('phone')}
                onBlur={() => {
                  touch('phone')
                  revalidate('phone')
                }}
              />
              <InlineError message={field('phone')} />
            </div>

            {/* License Number */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Real Estate License Number
                </span>
              </label>
              <input
                type="text"
                placeholder="e.g. OMR-LIC-2026-99"
                className={`input input-bordered rounded-xl w-full text-sm ${field('licenseNumber') ? 'input-error' : 'focus:border-primary'}`}
                value={form.licenseNumber}
                onChange={set('licenseNumber')}
                onBlur={() => {
                  touch('licenseNumber')
                  revalidate('licenseNumber')
                }}
              />
              <InlineError message={field('licenseNumber')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Agency */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Agency / Firm Name
                </span>
              </label>
              <input
                type="text"
                placeholder="Optional"
                className={`input input-bordered rounded-xl w-full text-sm ${field('agency') ? 'input-error' : 'focus:border-primary'}`}
                value={form.agency}
                onChange={set('agency')}
                onBlur={() => {
                  touch('agency')
                  revalidate('agency')
                }}
              />
              <InlineError message={field('agency')} />
            </div>

            {/* Experience Years */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Experience (Years)
                </span>
              </label>
              <input
                type="number"
                min={0}
                max={50}
                placeholder="e.g. 5"
                className={`input input-bordered rounded-xl w-full text-sm ${field('experienceYears') ? 'input-error' : 'focus:border-primary'}`}
                value={form.experienceYears}
                onChange={set('experienceYears')}
                onBlur={() => {
                  touch('experienceYears')
                  revalidate('experienceYears')
                }}
              />
              <InlineError message={field('experienceYears')} />
            </div>

            {/* Location */}
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Primary Location
                </span>
              </label>
              <input
                type="text"
                placeholder="e.g. Muscat / Shatti Al Qurum"
                className={`input input-bordered rounded-xl w-full text-sm ${field('location') ? 'input-error' : 'focus:border-primary'}`}
                value={form.location}
                onChange={set('location')}
                onBlur={() => {
                  touch('location')
                  revalidate('location')
                }}
              />
              <InlineError message={field('location')} />
            </div>
          </div>

          {/* Bio */}
          <div className="form-control w-full">
            <label className="label">
              <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                Professional Bio &amp; Background
              </span>
            </label>
            <textarea
              rows={4}
              placeholder="Tell us about your specialization, closed transactions, and client commitment..."
              className={`textarea textarea-bordered rounded-2xl w-full text-sm ${field('bio') ? 'textarea-error' : 'focus:border-primary'}`}
              value={form.bio}
              onChange={set('bio')}
              onBlur={() => {
                touch('bio')
                revalidate('bio')
              }}
            />
            <InlineError message={field('bio')} />
          </div>

          {/* Account password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Password <span className="text-error">*</span>
                </span>
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  className={`input input-bordered rounded-xl w-full text-sm pr-10 ${field('password') ? 'input-error' : 'focus:border-primary'}`}
                  value={form.password}
                  onChange={set('password')}
                  onBlur={() => {
                    touch('password')
                    revalidate('password')
                  }}
                  required
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-xs absolute right-1 top-1/2 -translate-y-1/2"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              <InlineError message={field('password')} />
            </div>

            <div className="form-control w-full">
              <label className="label">
                <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                  Confirm Password <span className="text-error">*</span>
                </span>
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="Re-enter password"
                className={`input input-bordered rounded-xl w-full text-sm ${field('confirm') ? 'input-error' : 'focus:border-primary'}`}
                value={form.confirm}
                onChange={set('confirm')}
                onBlur={() => {
                  touch('confirm')
                  revalidate('confirm')
                }}
                required
              />
              <InlineError message={field('confirm')} />
            </div>
          </div>

          {/* Terms Checkbox */}
          <div className="form-control pt-2">
            <label className="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
                className="checkbox checkbox-primary rounded-md"
                required
              />
              <span className="label-text text-xs text-base-content/80">
                I agree to platform verification checks, ethical standards, and code of conduct for licensed advisors.
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="pt-4 flex items-center justify-end gap-4 border-t border-base-200">
            <Link href="/agents" className="btn btn-ghost rounded-xl text-sm">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary rounded-xl px-8 font-semibold shadow-md"
            >
              {loading ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Submit Application'
              )}
            </button>
          </div>
        </form>
      </div>
    </article>
  )
}
