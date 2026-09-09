'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  FaWandMagicSparkles,
  FaPaperPlane,
  FaXmark,
  FaRotateRight,
  FaRegComments,
  FaLightbulb,
} from 'react-icons/fa6'
import { useTranslations, useLocale } from 'next-intl'
import { getLocalizedPath } from '@/i18n/path'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const GLOBAL_PROMPTS = [
  'Villas for sale in Muscat',
  'Luxury apartments for rent',
  'Can foreigners buy property in Oman?',
  'Top investment developments',
]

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

export function GlobalChatWidget() {
  const t = useTranslations('chat')
  const tForms = useTranslations('forms')
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const [loginRequired, setLoginRequired] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: t('welcome'),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open])

  const send = async (customPrompt?: string) => {
    const textToSend = (customPrompt ?? input).trim()
    if (!textToSend || loading) return

    const userMessage: Message = { role: 'user', content: textToSend }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)
    setError('')

    // Placeholder for streaming assistant response
    const assistantIndex = updatedMessages.length
    setMessages([...updatedMessages, { role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (res.status === 401) {
          setLoginRequired(true)
          setMessages((prev) => prev.slice(0, assistantIndex))
          return
        }
        throw new Error(data.error || 'Failed to connect to AI Assistant.')
      }

      if (!res.body) throw new Error('No response stream received.')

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
      setError(err.message || 'Something went wrong. Please try again.')
      // Remove empty assistant placeholder if failed
      setMessages((prev) => prev.slice(0, assistantIndex))
    } finally {
      setLoading(false)
    }
  }

  const resetChat = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          'Conversation reset. How can I assist you with Oman properties today?',
      },
    ])
    setError('')
    setLoginRequired(false)
  }

  const loginPrompt = loginRequired && (
    <div className="p-3 rounded-2xl bg-warning/10 border border-warning/20 text-xs text-base-content flex flex-col gap-2">
      <span>{t('loginRequired')}</span>
      <Link
        href={getLocalizedPath(locale, '/login')}
        className="btn btn-primary btn-xs rounded-lg self-start"
        onClick={() => setOpen(false)}
      >
        {t('loginCta')}
      </Link>
    </div>
  )

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Toggle Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-primary btn-circle size-14 shadow-xl ring-4 ring-base-100 hover:scale-105 transition-transform flex items-center justify-center"
          aria-label="Open AI Assistant"
        >
          <FaWandMagicSparkles className="text-xl" />
        </button>
      )}

      {/* Floating Chat Modal */}
      {open && (
        <div className="flex flex-col w-[360px] sm:w-[400px] h-[520px] max-h-[85vh] rounded-3xl bg-base-100 shadow-2xl ring-1 ring-base-300 border border-base-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-base-200/80 border-b border-base-200">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-content shadow-sm">
                <FaWandMagicSparkles className="text-sm" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-sm font-bold text-base-content leading-tight">
                  Real Estate AI Concierge
                </span>
                <span className="text-[10px] text-base-content/60 flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-success inline-block" /> Online · Verified Oman Listings
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                className="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-base-content"
                title="Reset conversation"
              >
                <FaRotateRight className="text-xs" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-base-content"
                aria-label="Close Chat"
              >
                <FaXmark className="text-sm" />
              </button>
            </div>
          </div>

          {/* Message Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-base-100/50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`chat ${m.role === 'user' ? 'chat-end' : 'chat-start'}`}
              >
                <div
                  className={`chat-bubble text-xs leading-relaxed max-w-[85%] rounded-2xl whitespace-pre-line ${
                    m.role === 'user'
                      ? 'chat-bubble-primary text-white'
                      : 'bg-base-200 text-base-content border border-base-300/60'
                  }`}
                >
                  {m.content ? renderMarkdown(m.content) : (
                    <span className="flex items-center gap-1.5 py-1 text-primary">
                      <span className="loading loading-dots loading-xs" /> Thinking…
                    </span>
                  )}
                </div>
              </div>
            ))}

            {error && (
              <div className="p-3 rounded-2xl bg-error/10 border border-error/20 text-xs text-error">
                {error}
              </div>
            )}
            {loginPrompt}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          {messages.length <= 2 && !loginRequired && (
            <div className="px-4 py-2 border-t border-base-200/60 bg-base-200/30">
              <span className="text-[10px] font-semibold text-base-content/50 flex items-center gap-1 mb-1.5">
                <FaLightbulb className="text-amber-500 text-[9px]" /> Suggested Questions:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GLOBAL_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(p)}
                    disabled={loading}
                    className="btn btn-xs btn-ghost border border-base-300 rounded-lg text-[11px] font-normal normal-case hover:bg-base-200"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Box */}
          {!loginRequired && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                send()
              }}
              className="p-3 bg-base-100 border-t border-base-200 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={tForms('aiAssistantPlaceholder')}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                className="input input-sm input-bordered flex-1 rounded-xl text-xs focus:input-primary"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="btn btn-primary btn-sm btn-circle shrink-0 disabled:opacity-40"
                aria-label={tForms('send')}
              >
                <FaPaperPlane className="text-xs" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
