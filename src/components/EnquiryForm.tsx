'use client'
import React, { useState } from 'react'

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
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setError('')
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
        setError(data.error ?? 'Error submitting enquiry.')
      }
    } catch {
      setStatus('error')
      setError('Error submitting enquiry.')
    }
  }

  if (status === 'success') return <p>Enquiry submitted successfully!</p>

  return (
    <form className="enquiry-form" onSubmit={handleSubmit}>
      {!authenticated && (
        <>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Phone
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </>
      )}
      <label>
        Message
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Enter your enquiry message..."
          required
        />
      </label>
      <label>
        Preferred contact
        <select value={contactMethod} onChange={(e) => setContactMethod(e.target.value)}>
          <option value="email">Email</option>
          <option value="phone">Phone</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </label>
      <button type="submit" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Submitting...' : 'Submit Enquiry'}
      </button>
      {status === 'error' && <p className="error">{error}</p>}
    </form>
  )
}