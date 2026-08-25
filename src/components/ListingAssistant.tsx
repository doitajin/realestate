'use client'

import { useState } from 'react'
import {
  FaWandMagicSparkles,
  FaPaperPlane,
  FaLightbulb,
  FaRotateRight,
} from 'react-icons/fa6'

export function ListingAssistant({ propertyTitle }: { propertyTitle?: string }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const sampleQuestions = [
    'What are the payment terms?',
    'Is the price negotiable?',
    'Nearby amenities?',
  ]

  const ask = async (customQ?: string) => {
    const q = (customQ ?? question).trim()
    if (!q || loading) return
    if (customQ) setQuestion(customQ)
    setLoading(true)
    setError('')
    setAnswer('')
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, context: propertyTitle }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error ?? 'Unable to get an answer right now. Please try again.')
      } else {
        setAnswer(data.answer ?? '')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
      <div className="card-body gap-3.5 p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-base-200 pb-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FaWandMagicSparkles className="text-sm" />
            </div>
            <div className="flex flex-col">
              <h3 className="font-display text-sm font-bold leading-tight text-base-content">
                Ask AI Assistant
              </h3>
              <span className="text-[11px] text-base-content/60">Instant answers about this listing</span>
            </div>
          </div>
          <span className="badge badge-soft badge-primary text-[10px] font-semibold">AI Powered</span>
        </div>

        {/* Suggestion Chips */}
        {!answer && (
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1 text-[11px] font-medium text-base-content/60">
              <FaLightbulb className="text-amber-500 text-[10px]" /> Popular Questions:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {sampleQuestions.map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => ask(sq)}
                  disabled={loading}
                  className="btn btn-sm btn-ghost rounded-full border border-base-200 normal-case"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Form */}
        <div className="relative">
          <textarea
            className="textarea textarea-bordered w-full resize-none rounded-2xl bg-base-100 pr-10 text-xs leading-relaxed focus:textarea-primary min-h-[70px]"
            rows={2}
            placeholder="Ask anything about prices, neighborhood, amenities, or payment plans…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                ask()
              }
            }}
          />
          <button
            type="button"
            className="btn btn-circle btn-primary btn-xs absolute bottom-3.5 right-2.5 shadow-sm disabled:opacity-40"
            onClick={() => ask()}
            disabled={loading || !question.trim()}
            aria-label="Send Question"
          >
            <FaPaperPlane className="text-[10px]" />
          </button>
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-primary/15 bg-primary/5 p-3.5 text-xs text-primary">
            <span className="loading loading-spinner loading-xs" />
            <span className="font-medium">Searching property data and generating answer…</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-2xl border border-error/20 bg-error/10 p-3 text-xs text-error">
            {error}
          </div>
        )}

        {/* Answer Box */}
        {answer && (
          <div className="flex flex-col gap-2 rounded-2xl border border-base-200 bg-base-200/50 p-4 text-xs">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-base-content/80">
              <span>Answer</span>
              <button
                type="button"
                onClick={() => {
                  setAnswer('')
                  setQuestion('')
                }}
                className="flex items-center gap-1 text-[10px] normal-case text-base-content/50 transition-colors hover:text-primary"
              >
                <FaRotateRight className="text-[9px]" /> Ask another
              </button>
            </div>
            <p className="whitespace-pre-line leading-relaxed text-base-content/90">{answer}</p>
          </div>
        )}
      </div>
    </div>
  )
}
