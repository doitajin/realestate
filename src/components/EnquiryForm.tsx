'use client'
import React, { useState } from 'react'
import { makeEnquirySchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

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
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setServerError('')
    const parsed = parseForm(makeEnquirySchema(!authenticated), {
      message,
      preferredContactMethod: contactMethod,
      name,
      email,
      phone,
    })
    if (parsed.errors) {
      setErrors(parsed.errors)
      setStatus('idle')
      return
    }
    setErrors(null)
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
        setServerError(data.error ?? 'Error submitting enquiry.')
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
            <input value={name} onChange={(e) => setName(e.target.value)} className="input input-bordered" aria-invalid={!!fieldError(errors, 'name')} />
            {fieldError(errors, 'name') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'name')}</span>
            )}
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input input-bordered" aria-invalid={!!fieldError(errors, 'email')} />
            {fieldError(errors, 'email') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'email')}</span>
            )}
          </label>
          <label className="form-control">
            <span className="label-text mb-1 font-semibold">Phone</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input input-bordered" aria-invalid={!!fieldError(errors, 'phone')} />
            {fieldError(errors, 'phone') && (
              <span className="text-error text-xs mt-1">{fieldError(errors, 'phone')}</span>
            )}
          </label>
        </>
      )}
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Message</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Enter your enquiry message..."
          className="textarea textarea-bordered"
          aria-invalid={!!fieldError(errors, 'message')}
        />
        {fieldError(errors, 'message') && (
          <span className="text-error text-xs mt-1">{fieldError(errors, 'message')}</span>
        )}
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Preferred contact</span>
        <select value={contactMethod} onChange={(e) => setContactMethod(e.target.value)} className="select select-bordered">
          <option value="email">Email</option>
          <option value="phone">Phone</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </label>
      <button type="submit" className="btn btn-primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Submitting...' : 'Submit Enquiry'}
      </button>
      {status === 'error' && <p className="error text-error text-sm">{serverError}</p>}
    </form>
  )
}
