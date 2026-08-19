'use client'
import React, { useState } from 'react'
import { makeEnquirySchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export const EnquiryForm = ({
  propertyId,
  authenticated = true,
}: {
  propertyId: string
  authenticated?: boolean
}) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [contactMethod, setContactMethod] = useState('email')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [serverError, setServerError] = useState('')

  const getValues = () => ({
    message,
    preferredContactMethod: contactMethod,
    name,
    email,
    phone,
  })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeEnquirySchema(!authenticated),
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) {
      setStatus('idle')
      return
    }
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property: propertyId,
          message,
          preferredContactMethod: contactMethod,
          name,
          email,
          phone,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus('success')
        setMessage('')
      } else {
        setStatus('error')
        if (data.field) setFieldError(data.field, data.error ?? 'Error submitting enquiry.')
        else setServerError(data.error ?? 'Error submitting enquiry.')
      }
    } catch {
      setStatus('error')
      setServerError('Error submitting enquiry.')
    }
  }

  if (status === 'success') return <p>Enquiry submitted successfully!</p>

  return (
    <form className="enquiry-form flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
      {!authenticated && (
        <>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Name</span>
            <input
              value={name}
              className="input input-bordered"
              aria-invalid={!!err('name')}
              onBlur={() => { touch('name'); revalidate('name') }}
              onChange={(e) => { setName(e.target.value); revalidate('name') }}
            />
            <InlineError message={err('name')} />
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Email</span>
            <input
              type="email"
              value={email}
              className="input input-bordered"
              aria-invalid={!!err('email')}
              onBlur={() => { touch('email'); revalidate('email') }}
              onChange={(e) => { setEmail(e.target.value); revalidate('email') }}
            />
            <InlineError message={err('email')} />
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Phone</span>
            <input
              type="tel"
              value={phone}
              className="input input-bordered"
              aria-invalid={!!err('phone')}
              onBlur={() => { touch('phone'); revalidate('phone') }}
              onChange={(e) => { setPhone(e.target.value); revalidate('phone') }}
            />
            <InlineError message={err('phone')} />
          </label>
        </>
      )}
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Message</span>
        <textarea
          value={message}
          placeholder="Enter your enquiry message..."
          className="textarea textarea-bordered"
          aria-invalid={!!err('message')}
          onBlur={() => { touch('message'); revalidate('message') }}
          onChange={(e) => { setMessage(e.target.value); revalidate('message') }}
        />
        <InlineError message={err('message')} />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Preferred contact</span>
        <select
          value={contactMethod}
          className="select select-bordered"
          onChange={(e) => setContactMethod(e.target.value)}
        >
          <option value="email">Email</option>
          <option value="phone">Phone</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </label>
      <button type="submit" className="btn btn-primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Submitting...' : 'Submit Enquiry'}
      </button>
      <InlineError message={err('_')} />
      {status === 'error' && <p className="text-error text-sm">{serverError}</p>}
    </form>
  )
}
