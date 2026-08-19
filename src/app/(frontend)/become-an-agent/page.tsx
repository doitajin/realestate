'use client'

import { useState } from 'react'
import Link from 'next/link'
import { agentApplicationSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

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
  })
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = parseForm(agentApplicationSchema, { ...form, agreeToTerms })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    try {
      const res = await fetch('/api/agent-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          experienceYears:
            parsed.data.experienceYears == null ? undefined : Number(parsed.data.experienceYears),
          agreeToTerms: true,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.error || 'Could not submit your application.')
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

  const field = (name: string) => fieldError(errors, name)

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
          <input name="fullName" className="input input-bordered" maxLength={120} value={form.fullName} onChange={set('fullName')} aria-invalid={!!field('fullName')} />
          {field('fullName') && <span className="text-error text-xs mt-1">{field('fullName')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input name="email" type="email" className="input input-bordered" value={form.email} onChange={set('email')} aria-invalid={!!field('email')} />
          {field('email') && <span className="text-error text-xs mt-1">{field('email')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Phone</span>
          <input name="phone" type="tel" className="input input-bordered" value={form.phone} onChange={set('phone')} aria-invalid={!!field('phone')} />
          {field('phone') && <span className="text-error text-xs mt-1">{field('phone')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Real estate license number</span>
          <input name="licenseNumber" className="input input-bordered" maxLength={80} value={form.licenseNumber} onChange={set('licenseNumber')} aria-invalid={!!field('licenseNumber')} />
          {field('licenseNumber') && <span className="text-error text-xs mt-1">{field('licenseNumber')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Agency / brokerage</span>
          <input name="agency" className="input input-bordered" maxLength={120} value={form.agency} onChange={set('agency')} aria-invalid={!!field('agency')} />
          {field('agency') && <span className="text-error text-xs mt-1">{field('agency')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Years of experience</span>
          <input name="experienceYears" type="number" min={0} max={60} className="input input-bordered" value={form.experienceYears} onChange={set('experienceYears')} aria-invalid={!!field('experienceYears')} />
          {field('experienceYears') && <span className="text-error text-xs mt-1">{field('experienceYears')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Primary area of operation</span>
          <input name="location" className="input input-bordered" maxLength={120} value={form.location} onChange={set('location')} aria-invalid={!!field('location')} />
          {field('location') && <span className="text-error text-xs mt-1">{field('location')}</span>}
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">About you</span>
          <textarea name="bio" className="textarea textarea-bordered" rows={4} maxLength={2000} value={form.bio} onChange={set('bio')} aria-invalid={!!field('bio')} />
          {field('bio') && <span className="text-error text-xs mt-1">{field('bio')}</span>}
        </label>
        <label className="label cursor-pointer justify-start gap-2">
          <input type="checkbox" name="agreeToTerms" className="checkbox" checked={agreeToTerms} onChange={(e) => setAgreeToTerms(e.target.checked)} aria-invalid={!!field('agreeToTerms')} />
          <span>I agree to the agent terms and code of conduct</span>
        </label>
        {field('agreeToTerms') && <span className="text-error text-xs">{field('agreeToTerms')}</span>}
        {serverError && <p className="text-error text-sm">{serverError}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting…' : 'Submit application'}
        </button>
      </form>
    </div>
  )
}
