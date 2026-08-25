'use client'

import { useState } from 'react'

export default function ContactForm({ email }: { email?: string }) {
  const [sent, setSent] = useState(false)
  const [values, setValues] = useState({ name: '', email: '', phone: '', message: '' })

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSent(true)
  }

  if (sent) {
    return (
      <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
        <div className="card-body items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12 4 4 10-10" />
            </svg>
          </span>
          <h3 className="card-title justify-center">Message sent</h3>
          <p className="text-base-content/70">
            Thanks {values.name || 'there'} — we’ve received your message and will reply within one
            business day.
          </p>
          <div className="card-actions mt-2">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { setSent(false); setValues({ name: '', email: '', phone: '', message: '' }) }}>
              Send another
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="card-body gap-4">
        <div className="space-y-1">
          <h2 className="card-title text-xl">Send us a message</h2>
          <p className="text-base-content/70">Tell us what you’re looking for and we’ll be in touch.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Name</legend>
            <input
              className="input w-full"
              type="text"
              placeholder="Your name"
              required
              value={values.name}
              onChange={(e) => setValues((s) => ({ ...s, name: e.target.value }))}
            />
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Email</legend>
            <input
              className="input w-full"
              type="email"
              placeholder="you@example.com"
              required
              value={values.email}
              onChange={(e) => setValues((s) => ({ ...s, email: e.target.value }))}
            />
          </fieldset>
        </div>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Phone <span className="opacity-60">(optional)</span></legend>
          <input
            className="input w-full"
            type="tel"
            placeholder="+968 ..."
            value={values.phone}
            onChange={(e) => setValues((s) => ({ ...s, phone: e.target.value }))}
          />
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Message</legend>
          <textarea
            className="textarea w-full"
            placeholder="How can we help?"
            rows={4}
            required
            value={values.message}
            onChange={(e) => setValues((s) => ({ ...s, message: e.target.value }))}
          />
        </fieldset>

        <div className="card-actions">
          <button type="submit" className="btn btn-primary">
            Send message
          </button>
          {email && (
            <a href={`mailto:${email}`} className="btn btn-ghost">
              Or email us
            </a>
          )}
        </div>
      </div>
    </form>
  )
}
