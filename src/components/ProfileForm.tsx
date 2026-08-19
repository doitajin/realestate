'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Initial = {
  name: string
  email: string
  phone: string
  preferredLanguage: string
  emailVerified: boolean
  buyRentPreference: string
  budgetMin: number | null
  budgetMax: number | null
  preferredLocations: string[]
}

export const ProfileForm = ({ initial }: { initial: Initial }) => {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [preferredLanguage, setPreferredLanguage] = useState(initial.preferredLanguage)
  const [buyRentPreference, setBuyRentPreference] = useState(initial.buyRentPreference)
  const [budgetMin, setBudgetMin] = useState(initial.budgetMin?.toString() ?? '')
  const [budgetMax, setBudgetMax] = useState(initial.budgetMax?.toString() ?? '')
  const [preferredLocations, setPreferredLocations] = useState(
    (initial.preferredLocations ?? []).join(', '),
  )
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resendError, setResendError] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    const body: Record<string, unknown> = {
      name,
      phone,
      preferredLanguage,
      buyRentPreference,
      budgetMin: budgetMin ? Number(budgetMin) : null,
      budgetMax: budgetMax ? Number(budgetMax) : null,
      preferredLocations: preferredLocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }
    if (password) body.password = password

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not update profile.')
        return
      }
      setSuccess(true)
      setPassword('')
      router.refresh()
    } catch {
      setError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResendState('sending')
    setResendError('')
    try {
      const res = await fetch('/api/auth/resend-verification', { method: 'POST' })
      if (res.ok) {
        setResendState('sent')
      } else {
        const data = await res.json().catch(() => ({}))
        setResendError(data?.error || 'Could not resend.')
        setResendState('error')
      }
    } catch {
      setResendError('Something went wrong.')
      setResendState('error')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Name</span>
        <input
          className="input input-bordered"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Email</span>
        <input className="input input-bordered" value={initial.email} disabled />
        {initial.emailVerified ? (
          <span className="text-success text-xs mt-1">✓ Verified</span>
        ) : (
          <span className="text-warning text-xs mt-1 flex items-center gap-2">
            Not verified
            <button
              type="button"
              className="link link-primary text-xs"
              onClick={handleResend}
              disabled={resendState === 'sending'}
            >
              {resendState === 'sending' ? 'Sending…' : 'Resend verification'}
            </button>
          </span>
        )}
        {resendState === 'sent' && (
          <span className="text-success text-xs mt-1">Verification email sent.</span>
        )}
        {resendState === 'error' && (
          <span className="text-error text-xs mt-1">{resendError}</span>
        )}
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Phone</span>
        <input
          className="input input-bordered"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Preferred language</span>
        <select
          className="select select-bordered"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>
      </label>

      <fieldset className="fieldset border border-base-300 rounded-box p-3">
        <legend className="fieldset-legend text-sm">Property preferences</legend>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Looking to</span>
          <select
            className="select select-bordered"
            value={buyRentPreference}
            onChange={(e) => setBuyRentPreference(e.target.value)}
          >
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
            <option value="either">Either</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Budget min (OMR)</span>
            <input
              className="input input-bordered"
              type="number"
              min={0}
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
            />
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Budget max (OMR)</span>
            <input
              className="input input-bordered"
              type="number"
              min={0}
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />
          </label>
        </div>
        <label className="form-control mt-2">
          <span className="label-text mb-1 font-semibold">Preferred locations (comma separated)</span>
          <input
            className="input input-bordered"
            value={preferredLocations}
            onChange={(e) => setPreferredLocations(e.target.value)}
            placeholder="Muscat, Sohar"
          />
        </label>
      </fieldset>

      <label className="form-control">
        <span className="label-text mb-1 font-semibold">New password (optional)</span>
        <input
          className="input input-bordered"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Leave blank to keep current"
          minLength={8}
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : 'Save changes'}
      </button>
      {error && <p className="text-error text-sm">{error}</p>}
      {success && <p className="text-success text-sm">Profile updated.</p>}
    </form>
  )
}
