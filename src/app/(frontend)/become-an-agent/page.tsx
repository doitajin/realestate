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
      <div className="auth-page">
        <h1>Application received</h1>
        <p className="muted">
          Thank you for applying to join our agent network. Our team will review your application
          and get back to you by email.
        </p>
        <Link href="/" className="btn-primary">
          Back to home
        </Link>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <h1>Become an agent</h1>
      <p className="muted">
        Join our network of real estate professionals. Submit your details below and our team will
        review your application.
      </p>
      <form onSubmit={handleSubmit} className="auth-form" noValidate>
        <label className={labelClass}>
          Full name
          <input name="fullName" className={inputClass} required maxLength={120} />
        </label>
        <label className={labelClass}>
          Email
          <input name="email" type="email" className={inputClass} required />
        </label>
        <label className={labelClass}>
          Phone
          <input name="phone" type="tel" className={inputClass} />
        </label>
        <label className={labelClass}>
          Real estate license number
          <input name="licenseNumber" className={inputClass} maxLength={80} />
        </label>
        <label className={labelClass}>
          Agency / brokerage
          <input name="agency" className={inputClass} maxLength={120} />
        </label>
        <label className={labelClass}>
          Years of experience
          <input name="experienceYears" type="number" min={0} max={60} className={inputClass} />
        </label>
        <label className={labelClass}>
          Primary area of operation
          <input name="location" className={inputClass} maxLength={120} />
        </label>
        <label className={labelClass}>
          About you
          <textarea name="bio" className={inputClass} rows={4} maxLength={2000} />
        </label>
        <label className={`${labelClass} auth-checkbox`}>
          <input type="checkbox" name="agreeToTerms" required />
          I agree to the agent terms and code of conduct
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Submitting…' : 'Submit application'}
        </button>
      </form>
    </div>
  )
}
