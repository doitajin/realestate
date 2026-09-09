'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'
import type { ListingAssistantContext } from '@/lib/publicDto'
import { ViewingRequestForm } from '@/components/ViewingRequestForm'
import { EnquiryForm } from '@/components/EnquiryForm'
import {
  FaWandMagicSparkles,
  FaPaperPlane,
  FaLightbulb,
  FaRotateRight,
  FaCalendarCheck,
  FaEnvelope,
} from 'react-icons/fa6'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

// Robust parser for **bold**, [markdown links](url), raw URLs, and newlines
function renderMarkdown(content: string) {
  if (!content) return null
  const lines = content.split('\n')

  return lines.map((line, lineIdx) => {
    const elements: React.ReactNode[] = []
    let lastIndex = 0
    const regex = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s)]+)/g
    let match: RegExpExecArray | null

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        elements.push(line.substring(lastIndex, match.index))
      }

      if (match[1] && match[2]) {
        // [Link Title](url)
        const title = match[1]
        const href = match[2]
        elements.push(
          <Link
            key={`md-link-${lineIdx}-${match.index}`}
            href={href}
            className="text-primary font-bold underline underline-offset-2 hover:opacity-80 cursor-pointer inline-flex items-center gap-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            {title}
          </Link>
        )
      } else if (match[3]) {
        // **bold**
        elements.push(
          <strong key={`md-b-${lineIdx}-${match.index}`} className="font-bold text-base-content">
            {match[3]}
          </strong>
        )
      } else if (match[4]) {
        // raw URL
        const rawUrl = match[4]
        elements.push(
          <a
            key={`md-raw-${lineIdx}-${match.index}`}
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-bold underline underline-offset-2 hover:opacity-80 cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          >
            {rawUrl}
          </a>
        )
      }

      lastIndex = regex.lastIndex
    }

    if (lastIndex < line.length) {
      elements.push(line.substring(lastIndex))
    }

    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {elements}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    )
  })
}

export function ListingAssistant({
  propertyContext,
  propertyId,
  authenticated,
}: {
  propertyContext: ListingAssistantContext
  propertyId: string
  authenticated: boolean
}) {
  const t = useTranslations('chat')
  const locale = useLocale()
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginRequired, setLoginRequired] = useState(false)
  /** Which inline booking form is expanded (null = both collapsed). */
  const [activeAction, setActiveAction] = useState<'viewing' | 'enquiry' | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const sampleQuestions = [
    'What are the payment terms & schedule?',
    'What amenities and features are included?',
    'Is the price negotiable?',
    'How do I schedule a viewing?',
  ]

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const ask = async (customQ?: string) => {
    const q = (customQ ?? question).trim()
    if (!q || loading) return

    const userMessage: Message = { role: 'user', content: q }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setQuestion('')
    setLoading(true)
    setError('')

    const assistantIndex = updatedMessages.length
    setMessages([...updatedMessages, { role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          propertyContext,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (res.status === 401) {
          setLoginRequired(true)
          setMessages((prev) => prev.slice(0, assistantIndex))
          return
        }
        throw new Error(data?.error ?? 'Unable to get an answer right now. Please try again.')
      }

      if (!res.body) throw new Error('No stream received from server.')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        setMessages((prev) => {
          const next = [...prev]
          if (next[assistantIndex]) {
            const prevContent =
              typeof next[assistantIndex].content === 'string' ? next[assistantIndex].content : ''
            next[assistantIndex] = { ...next[assistantIndex], content: prevContent + chunk }
          }
          return next
        })
      }
    } catch (err: any) {
      setError(err.message || 'Network error. Please try again.')
      setMessages((prev) => prev.slice(0, assistantIndex))
    } finally {
      setLoading(false)
    }
  }

  const resetChat = () => {
    setMessages([])
    setError('')
    setQuestion('')
    setLoginRequired(false)
  }

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60 overflow-hidden">
      <div className="card-body gap-4 p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FaWandMagicSparkles className="text-base" />
            </div>
            <div className="flex flex-col">
              <h3 className="font-display text-sm font-bold leading-tight text-base-content">
                Ask AI Assistant
              </h3>
              <span className="text-[11px] text-base-content/60">
                Instant verified answers about this listing
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={resetChat}
                className="btn btn-ghost btn-xs text-base-content/50 hover:text-primary gap-1"
                title="Restart conversation"
              >
                <FaRotateRight className="text-[10px]" /> Reset
              </button>
            )}
            <span className="badge badge-soft badge-primary text-[10px] font-semibold">
              AI Powered
            </span>
          </div>
        </div>

        {/* Suggestion Chips (when no messages yet) */}
        {messages.length === 0 && (
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-1 text-[11px] font-medium text-base-content/60">
              <FaLightbulb className="text-amber-500 text-[10px]" /> Quick Questions:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {sampleQuestions.map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => ask(sq)}
                  disabled={loading}
                  className="btn btn-sm btn-ghost border border-base-200 rounded-xl text-xs font-normal normal-case hover:bg-base-200"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation Message Stream */}
        {messages.length > 0 && (
          <div className="flex flex-col gap-3 max-h-[320px] overflow-y-auto p-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`chat ${m.role === 'user' ? 'chat-end' : 'chat-start'}`}
              >
                <div
                  className={`chat-bubble text-xs leading-relaxed max-w-[90%] rounded-2xl whitespace-pre-line ${
                    m.role === 'user'
                      ? 'chat-bubble-primary text-white'
                      : 'bg-base-200 text-base-content border border-base-300/60'
                  }`}
                >
                  {m.content ? renderMarkdown(m.content) : (
                    <span className="flex items-center gap-1.5 py-1 text-primary">
                      <span className="loading loading-dots loading-xs" /> Answering…
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-2xl border border-error/20 bg-error/10 p-3 text-xs text-error">
            {error}
          </div>
        )}

        {/* Login Required (401 from the AI endpoint) */}
        {loginRequired && (
          <div className="rounded-2xl border border-warning/20 bg-warning/10 p-3 text-xs text-base-content flex flex-col gap-2">
            <span>{t('loginRequired')}</span>
            <Link
              href={getLocalizedPath(locale, '/login')}
              className="btn btn-primary btn-xs rounded-lg self-start"
            >
              {t('loginCta')}
            </Link>
          </div>
        )}

        {/* Quick actions — book or enquire without typing into the chat */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-medium text-base-content/60">
            {t('quickActions')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveAction(activeAction === 'viewing' ? null : 'viewing')}
              aria-expanded={activeAction === 'viewing'}
              className={`btn btn-sm rounded-xl gap-1.5 text-xs font-semibold normal-case ${
                activeAction === 'viewing'
                  ? 'btn-primary'
                  : 'btn-ghost border border-base-200 hover:bg-base-200'
              }`}
            >
              <FaCalendarCheck className="text-[11px]" /> {t('bookViewing')}
            </button>
            <button
              type="button"
              onClick={() => setActiveAction(activeAction === 'enquiry' ? null : 'enquiry')}
              aria-expanded={activeAction === 'enquiry'}
              className={`btn btn-sm rounded-xl gap-1.5 text-xs font-semibold normal-case ${
                activeAction === 'enquiry'
                  ? 'btn-primary'
                  : 'btn-ghost border border-base-200 hover:bg-base-200'
              }`}
            >
              <FaEnvelope className="text-[11px]" /> {t('sendEnquiry')}
            </button>
          </div>
        </div>

        {/* Inline booking panel — same trusted forms used by the property tabs */}
        {activeAction && (
          <div className="rounded-2xl border border-base-300/70 bg-base-200/30 p-3">
            {activeAction === 'viewing' ? (
              <ViewingRequestForm propertyId={propertyId} authenticated={authenticated} />
            ) : (
              <EnquiryForm propertyId={propertyId} authenticated={authenticated} />
            )}
          </div>
        )}

        {/* Input Form */}
        {!loginRequired && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask()
            }}
            className="relative"
          >
            <input
              type="text"
              className="input input-bordered w-full rounded-2xl bg-base-100 pr-10 text-xs focus:input-primary"
              placeholder="Ask about payment plans, size, amenities, or viewings…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="btn btn-circle btn-primary btn-xs absolute right-2.5 top-1/2 -translate-y-1/2 shadow-sm disabled:opacity-40"
              disabled={loading || !question.trim()}
              aria-label="Send Question"
            >
              <FaPaperPlane className="text-[10px]" />
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
