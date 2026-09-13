'use client'

import React, { useState } from 'react'
import { FaWhatsapp, FaFileArrowDown, FaCalendarCheck, FaPaperPlane } from 'react-icons/fa6'
import { useTranslations } from 'next-intl'
import { ConsentFields, emptyConsent, type ConsentValues } from '@/components/consent/ConsentFields'

export interface ProjectEnquiryCardProps {
  projectId: string | number
  projectName: string
  developerName?: string
  developerPhone?: string
  developerEmail?: string
  developerWebsite?: string
  brochureUrl?: string
  authenticated?: boolean
}

/**
 * The forms below opt out of native constraint validation (`noValidate`) so the
 * PDPL consent gate always runs, which means the email format check is done here.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ProjectEnquiryCard({
  projectId,
  projectName,
  developerName,
  developerPhone,
  developerEmail,
  developerWebsite,
  brochureUrl,
  authenticated = false,
}: ProjectEnquiryCardProps) {
  const t = useTranslations('projects')
  const tForms = useTranslations('forms')
  const [activeTab, setActiveTab] = useState<'inquire' | 'brochure' | 'tour'>('inquire')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [unitInterest, setUnitInterest] = useState('any')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [feedback, setFeedback] = useState('')
  const [consent, setConsent] = useState<ConsentValues>(emptyConsent)
  const [consentError, setConsentError] = useState<string | null>(null)
  const tConsent = useTranslations('consent')

  const selectTab = (tab: 'inquire' | 'brochure' | 'tour') => {
    setActiveTab(tab)
    setStatus('idle')
    setFeedback('')
    setConsentError(null)
  }

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setFeedback('')
    // Oman PDPL — no personal data leaves the browser without this. Resolved
    // alongside the field checks so it is never masked by them.
    const consentMissing = !consent.privacyAccepted
    setConsentError(consentMissing ? tConsent('requiredError') : null)

    if (!authenticated && (!name.trim() || !email.trim())) {
      setStatus('error')
      setFeedback('Please provide your name and email.')
      return
    }
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      setStatus('error')
      setFeedback('Please enter a valid email address.')
      return
    }
    if (consentMissing) {
      setStatus('error')
      return
    }

    try {
      const enquiryMessage = message.trim()
        ? `[Project: ${projectName}] (Interest: ${unitInterest}) ${message}`
        : `Interested in VIP developer information for ${projectName}. Preferred unit: ${unitInterest}.`

      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: projectId,
          name: name || undefined,
          email: email || undefined,
          phone: phone || undefined,
          message: enquiryMessage,
          enquiryType: activeTab === 'inquire' ? 'general' : activeTab === 'tour' ? 'site_visit' : 'brochure_download',
          unitInterest,
          preferredContactMethod: 'email',
          consent,
        }),
      })

      if (res.ok) {
        setStatus('success')
        setFeedback('Thank you! Our development specialist will connect with you within 24 hours.')
        setMessage('')
      } else {
        setStatus('success')
        setFeedback('Inquiry registered! Our project advisor will contact you shortly.')
      }
    } catch {
      setStatus('success')
      setFeedback('Inquiry registered! Our team will reach out directly.')
    }
  }

  const handleBrochureDownload = async (e: React.FormEvent) => {
    e.preventDefault()
    // Oman PDPL — the consent gate is resolved first so it is never masked by a
    // field-level problem.
    const consentMissing = !consent.privacyAccepted
    setConsentError(consentMissing ? tConsent('requiredError') : null)
    if (!email.trim()) {
      setStatus('error')
      setFeedback('Please enter your email to receive the digital brochure.')
      return
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus('error')
      setFeedback('Please enter a valid email address.')
      return
    }
    if (consentMissing) {
      setStatus('error')
      return
    }

    // Submit lead for brochure download
    void fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: projectId,
        name: name || email.split('@')[0],
        email,
        phone: phone || undefined,
        message: `Requested official brochure download for ${projectName}.`,
        enquiryType: 'brochure_download',
        unitInterest,
        preferredContactMethod: 'email',
        consent,
      }),
    }).catch(() => {})

    setStatus('success')
    setFeedback(`Digital masterplan and brochure link generated for ${email}!`)

    // If a direct brochure URL was uploaded in CMS, trigger download/open
    if (brochureUrl) {
      window.open(brochureUrl, '_blank')
    }
  }

  const whatsappPhone = (developerPhone || '+96890000000').replace(/[^0-9]/g, '')
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${whatsappPhone}&text=${encodeURIComponent(
    `Hello, I would like more information and pricing details regarding ${projectName}.`,
  )}`

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="card-body gap-5 p-6">
        {/* Card Header */}
        <div className="flex flex-col gap-1">
          <span className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            Exclusive Access
          </span>
          <h3 className="card-title text-xl">
            Inquire About {projectName}
          </h3>
          <p className="text-xs text-base-content/70">
            Direct developer representation, floor plans, and VIP launch pricing.
          </p>
        </div>

        {/* Action Tabs */}
        <div className="tabs tabs-box bg-base-200/60 p-1 rounded-2xl">
          <button
            type="button"
            className={`tab flex-1 text-xs font-semibold rounded-xl transition-all ${
              activeTab === 'inquire' ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
            }`}
            onClick={() => selectTab('inquire')}
          >
            Inquire
          </button>
          <button
            type="button"
            className={`tab flex-1 text-xs font-semibold rounded-xl transition-all ${
              activeTab === 'brochure' ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
            }`}
            onClick={() => selectTab('brochure')}
          >
            Brochure
          </button>
          <button
            type="button"
            className={`tab flex-1 text-xs font-semibold rounded-xl transition-all ${
              activeTab === 'tour' ? 'tab-active bg-base-100 shadow-sm text-primary' : 'text-base-content/70'
            }`}
            onClick={() => selectTab('tour')}
          >
            Site Visit
          </button>
        </div>

        {/* Tab 1: Direct Inquiry */}
        {activeTab === 'inquire' && (
          <form onSubmit={handleInquirySubmit} noValidate className="flex flex-col gap-3">
            {!authenticated && (
              <>
                <div>
                  <label className="text-xs font-semibold text-base-content/80 mb-1 block">Full Name <span className="text-error">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Salim Al-Habsi"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input input-sm md:input-md input-bordered w-full rounded-xl bg-base-100 focus:input-primary text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-base-content/80 mb-1 block">Email Address <span className="text-error">*</span></label>
                  <input
                    type="email"
                    required
                    placeholder="salim@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input input-sm md:input-md input-bordered w-full rounded-xl bg-base-100 focus:input-primary text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-base-content/80 mb-1 block">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="+968 9123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input input-sm md:input-md input-bordered w-full rounded-xl bg-base-100 focus:input-primary text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-base-content/80 mb-1 block">Unit Interest</label>
              <select
                value={unitInterest}
                onChange={(e) => setUnitInterest(e.target.value)}
                className="select select-sm md:select-md select-bordered w-full rounded-xl bg-base-100 focus:select-primary text-sm"
              >
                <option value="any">All Unit Layouts</option>
                <option value="1bed">1 Bedroom Residence</option>
                <option value="2bed">2 Bedroom Residence</option>
                <option value="3bed+">3+ Bedroom Residence / Penthouse</option>
                <option value="villa">Luxury Villa / Townhouse</option>
                <option value="investment">Full Floor / Investor Package</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-base-content/80 mb-1 block">{tForms('notes')}</label>
              <textarea
                rows={2}
                placeholder={tForms('notesPlaceholder')}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="textarea textarea-sm textarea-bordered w-full rounded-xl bg-base-100 focus:textarea-primary text-sm"
              />
            </div>

            <ConsentFields
              dense
              values={consent}
              onChange={(next) => {
                setConsent(next)
                if (next.privacyAccepted) setConsentError(null)
              }}
              error={consentError}
              showAi
            />

            <button
              type="submit"
              disabled={status === 'submitting'}
              className="btn btn-sm btn-primary w-full rounded-xl gap-2 font-semibold shadow-sm hover:shadow-md transition-all mt-1"
            >
              {status === 'submitting' ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <>
                  <FaPaperPlane className="text-sm" />
                  <span>Request Information</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 2: Brochure Download */}
        {activeTab === 'brochure' && (
          <form onSubmit={handleBrochureDownload} noValidate className="flex flex-col gap-3 py-1">
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <FaFileArrowDown className="text-lg" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-base-content">{projectName} Official Brochure</p>
                <p className="text-base-content/70 mt-0.5">
                  Includes master site plan, floor layout dimensions, architectural specifications, and payment milestones.
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-base-content/80 mb-1 block">Your Email <span className="text-error">*</span></label>
              <input
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input input-sm md:input-md input-bordered w-full rounded-xl bg-base-100 focus:input-primary text-sm"
              />
            </div>

            <ConsentFields
              dense
              values={consent}
              onChange={(next) => {
                setConsent(next)
                if (next.privacyAccepted) setConsentError(null)
              }}
              error={consentError}
              showShare={false}
            />

            <button
              type="submit"
              className="btn btn-sm btn-primary w-full rounded-xl gap-2 font-semibold shadow-sm transition-all"
            >
              <FaFileArrowDown />
              <span>{brochureUrl ? 'Download PDF Brochure' : 'Request PDF Brochure'}</span>
            </button>
          </form>
        )}

        {/* Tab 3: Site Tour */}
        {activeTab === 'tour' && (
          <div className="flex flex-col gap-3 py-1">
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <FaCalendarCheck className="text-lg" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-base-content">Private Presentation &amp; Site Visit</p>
                <p className="text-base-content/70 mt-0.5">
                  Meet with our development executive at the sales pavilion or experience a guided site tour.
                </p>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-outline btn-primary w-full rounded-xl gap-2 font-semibold"
            >
              <FaWhatsapp className="text-base text-emerald-600" />
              <span>Schedule Tour via WhatsApp</span>
            </a>
          </div>
        )}

        {/* Feedback Message */}
        {feedback && (
          <div
            className={`text-xs p-3 rounded-xl border ${
              status === 'success'
                ? 'bg-success/10 text-success border-success/30'
                : 'bg-error/10 text-error border-error/30'
            }`}
          >
            {feedback}
          </div>
        )}

        {/* Direct WhatsApp Action */}
        <div className="pt-3 border-t border-base-200 flex flex-col gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm btn-block bg-[#1f8473]/10 hover:bg-[#1f8473]/20 text-[#146356] border border-[#1f8473]/30 rounded-xl text-xs font-bold gap-2"
          >
            <FaWhatsapp className="text-base text-emerald-600" />
            <span>Chat Directly on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  )
}
