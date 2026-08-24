'use client'
import React, { useState } from 'react'
import { makeEnquirySchema } from '@/lib/schemas'
import { useInlineForm, InlineError } from '@/lib/useInlineForm'
import { FaCheck, FaPaperPlane } from 'react-icons/fa6'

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

  if (status === 'success') {
    return (
      <div className="py-8 px-4 text-center flex flex-col items-center gap-3 bg-success/5 border border-success/20 rounded-2xl">
        <div className="w-12 h-12 rounded-full bg-success text-white flex items-center justify-center text-xl shadow-xs">
          <FaCheck />
        </div>
        <h3 className="font-bold text-base text-base-content font-display">Enquiry Sent Successfully</h3>
        <p className="text-xs text-base-content/70 leading-relaxed">
          Our verified advisory team has received your request and will contact you shortly.
        </p>
      </div>
    )
  }

  const field = (name: string) => err(name)

  return (
    <form className="flex flex-col gap-4 w-full" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error text-xs rounded-xl py-2 px-3 shadow-2xs">
          <span>{serverError}</span>
        </div>
      )}

      {!authenticated && (
        <>
          <div className="form-control w-full">
            <label className="label py-1">
              <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                Full Name <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="text"
              placeholder="e.g. Ahmed Al-Balushi"
              value={name}
              className={`input input-bordered input-sm rounded-xl w-full text-sm ${field('name') ? 'input-error' : 'focus:border-primary'}`}
              aria-invalid={!!field('name')}
              onBlur={() => { touch('name'); revalidate('name') }}
              onChange={(e) => { setName(e.target.value); revalidate('name') }}
              required
            />
            <InlineError message={field('name')} />
          </div>

          <div className="form-control w-full">
            <label className="label py-1">
              <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                Email Address <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="email"
              placeholder="ahmed@example.com"
              value={email}
              className={`input input-bordered input-sm rounded-xl w-full text-sm ${field('email') ? 'input-error' : 'focus:border-primary'}`}
              aria-invalid={!!field('email')}
              onBlur={() => { touch('email'); revalidate('email') }}
              onChange={(e) => { setEmail(e.target.value); revalidate('email') }}
              required
            />
            <InlineError message={field('email')} />
          </div>

          <div className="form-control w-full">
            <label className="label py-1">
              <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
                Phone Number
              </span>
            </label>
            <input
              type="tel"
              placeholder="+968 9123 4567"
              value={phone}
              className={`input input-bordered input-sm rounded-xl w-full text-sm ${field('phone') ? 'input-error' : 'focus:border-primary'}`}
              aria-invalid={!!field('phone')}
              onBlur={() => { touch('phone'); revalidate('phone') }}
              onChange={(e) => { setPhone(e.target.value); revalidate('phone') }}
            />
            <InlineError message={field('phone')} />
          </div>
        </>
      )}

      <div className="form-control w-full">
        <label className="label py-1">
          <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
            Message <span className="text-error">*</span>
          </span>
        </label>
        <textarea
          rows={3}
          value={message}
          placeholder="I am interested in this property and would like to arrange a viewing..."
          className={`textarea textarea-bordered rounded-xl w-full text-sm ${field('message') ? 'textarea-error' : 'focus:border-primary'}`}
          aria-invalid={!!field('message')}
          onBlur={() => { touch('message'); revalidate('message') }}
          onChange={(e) => { setMessage(e.target.value); revalidate('message') }}
          required
        />
        <InlineError message={field('message')} />
      </div>

      <div className="form-control w-full">
        <label className="label py-1">
          <span className="label-text font-semibold text-xs uppercase tracking-wider text-base-content/70">
            Preferred Contact Method
          </span>
        </label>
        <select
          value={contactMethod}
          className="select select-bordered select-sm rounded-xl w-full text-sm focus:border-primary"
          onChange={(e) => setContactMethod(e.target.value)}
        >
          <option value="email">Email</option>
          <option value="phone">Phone Call</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
        <InlineError message={field('preferredContactMethod')} />
      </div>

      <button
        type="submit"
        className="btn btn-primary rounded-xl w-full font-semibold text-sm gap-2 mt-2 shadow-sm"
        disabled={status === 'submitting'}
      >
        {status === 'submitting' ? (
          <span className="loading loading-spinner loading-sm"></span>
        ) : (
          <>
            <FaPaperPlane className="text-xs" />
            <span>Submit Direct Enquiry</span>
          </>
        )}
      </button>

      <InlineError message={err('_')} />
    </form>
  )
}
