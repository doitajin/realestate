'use client'

import { useState } from 'react'
import Link from 'next/link'

const inputClass = 'auth-input'
const labelClass = 'auth-label'

export default function BecomeAnAgentPage() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const agree = (formData.get('agreeToTerms') as string) === 'on'

    const body = {
      fullName: (formData.get('fullName') as string) || '',
      email: (formData.get('email') as string) || '',
      phone: (formData.get('phone') as string) || '',
      licenseNumber: (formData.get('licenseNumber') as string) || '',
      agency: (formData.get('agency') as string) || '',
      experienceYears: formData.get('experienceYears')
        ? Number(formData.get('experienceYears'))
        : undefined,
      location: (formData.get('location') as string) || '',
      bio: (formData.get('bio') as string) || '',
      agreeToTerms: agree,
    }

    try {
      const res = await fetch('/api/agent-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not submit your application.')
        return
      }
      setSuccess(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="card bg-base-100 shadow max-w-2xl mx-auto p-6">
        <h1>Application received</h1>
        <p className="muted">
          Thank you for applying to join our agent network. Our team will review your application
          and get back to you by email.
        </p>
        <Link href="/" className="btn btn-primary">
          Back to home
        </Link>
      </div>
    )
  }

  return (
    <div className="card bg-base-100 shadow max-w-2xl mx-auto p-6">
      <h1>Become an agent</h1>
      <p className="muted">
        Join our network of real estate professionals. Submit your details below and our team will
        review your application.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Full name</span>
          <input name="fullName" className="input input-bordered" required maxLength={120} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input name="email" type="email" className="input input-bordered" required />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Phone</span>
          <input name="phone" type="tel" className="input input-bordered" />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Real estate license number</span>
          <input name="licenseNumber" className="input input-bordered" maxLength={80} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Agency / brokerage</span>
          <input name="agency" className="input input-bordered" maxLength={120} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Years of experience</span>
          <input name="experienceYears" type="number" min={0} max={60} className="input input-bordered" />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Primary area of operation</span>
          <input name="location" className="input input-bordered" maxLength={120} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">About you</span>
          <textarea name="bio" className="textarea textarea-bordered" rows={4} maxLength={2000} />
        </label>
        <label className="label cursor-pointer justify-start gap-2">
          <input type="checkbox" name="agreeToTerms" className="checkbox" required />
          <span>I agree to the agent terms and code of conduct</span>
        </label>
        {error && <p className="text-error text-sm">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting…' : 'Submit application'}
        </button>
      </form>
    </div>
  )
}
