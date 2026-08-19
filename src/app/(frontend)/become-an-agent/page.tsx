'use client'

import { useState } from 'react'
import Link from 'next/link'
import { agentApplicationSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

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
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const getValues = () => ({ ...form, agreeToTerms })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    agentApplicationSchema,
    getValues,
  )

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? 'Could not submit your application.')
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

  const field = (name: string) => err(name)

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
          <input className="input input-bordered" maxLength={120} value={form.fullName} onChange={set('fullName')} onBlur={() => { touch('fullName'); revalidate('fullName') }} aria-invalid={!!field('fullName')} />
          <InlineError message={field('fullName')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input type="email" className="input input-bordered" value={form.email} onChange={set('email')} onBlur={() => { touch('email'); revalidate('email') }} aria-invalid={!!field('email')} />
          <InlineError message={field('email')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Phone</span>
          <input type="tel" className="input input-bordered" value={form.phone} onChange={set('phone')} onBlur={() => { touch('phone'); revalidate('phone') }} aria-invalid={!!field('phone')} />
          <InlineError message={field('phone')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Real estate license number</span>
          <input className="input input-bordered" maxLength={80} value={form.licenseNumber} onChange={set('licenseNumber')} onBlur={() => { touch('licenseNumber'); revalidate('licenseNumber') }} aria-invalid={!!field('licenseNumber')} />
          <InlineError message={field('licenseNumber')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Agency / brokerage</span>
          <input className="input input-bordered" maxLength={120} value={form.agency} onChange={set('agency')} onBlur={() => { touch('agency'); revalidate('agency') }} aria-invalid={!!field('agency')} />
          <InlineError message={field('agency')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Years of experience</span>
          <input type="number" min={0} max={60} className="input input-bordered" value={form.experienceYears} onChange={set('experienceYears')} onBlur={() => { touch('experienceYears'); revalidate('experienceYears') }} aria-invalid={!!field('experienceYears')} />
          <InlineError message={field('experienceYears')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Primary area of operation</span>
          <input className="input input-bordered" maxLength={120} value={form.location} onChange={set('location')} onBlur={() => { touch('location'); revalidate('location') }} aria-invalid={!!field('location')} />
          <InlineError message={field('location')} />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">About you</span>
          <textarea className="textarea textarea-bordered" rows={4} maxLength={2000} value={form.bio} onChange={set('bio')} onBlur={() => { touch('bio'); revalidate('bio') }} aria-invalid={!!field('bio')} />
          <InlineError message={field('bio')} />
        </label>
        <label className="label cursor-pointer justify-start gap-2">
          <input type="checkbox" className="checkbox" checked={agreeToTerms} onChange={(e) => { setAgreeToTerms(e.target.checked); touch('agreeToTerms'); revalidate('agreeToTerms') }} aria-invalid={!!field('agreeToTerms')} />
          <span>I agree to the agent terms and code of conduct</span>
        </label>
        <InlineError message={field('agreeToTerms')} />
        <InlineError message={err('_')} />
        {serverError && <p className="text-error text-sm">{serverError}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting…' : 'Submit application'}
        </button>
      </form>
    </div>
  )
}
