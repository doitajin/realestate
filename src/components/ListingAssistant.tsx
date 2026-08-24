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
    <div className="rounded-3xl p-1.5 bg-base-200/80 ring-1 ring-base-content/5 shadow-soft">
      <div className="rounded-[calc(1.5rem-0.375rem)] bg-base-100 p-5 flex flex-col gap-3.5 border border-base-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-base-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <FaWandMagicSparkles className="text-sm" />
            </div>
            <div className="flex flex-col">
              <h3 className="font-bold text-sm font-display text-base-content leading-tight">
                Ask AI Assistant
              </h3>
              <span className="text-[11px] text-base-content/60">Instant answers about this listing</span>
            </div>
          </div>
          <span className="badge-sm badge-outline text-[10px] font-semibold text-primary">
            AI Powered
          </span>
        </div>

        {/* Suggestion Chips */}
        {!answer && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] text-base-content/60 flex items-center gap-1 font-medium">
              <FaLightbulb className="text-amber-500 text-[10px]" /> Popular Questions:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {sampleQuestions.map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => ask(sq)}
                  disabled={loading}
                  className="badge-sm bg-base-200/70 hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors text-[11px] py-2 px-2.5 cursor-pointer border border-base-200"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Form */}
        <div className="flex flex-col gap-2">
          <div className="relative">
            <textarea
              className="textarea textarea-bordered w-full rounded-2xl text-xs bg-base-100 focus:border-primary resize-none pr-10 min-h-[70px] leading-relaxed"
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
              className="btn btn-circle btn-primary btn-xs absolute right-2.5 bottom-3.5 shadow-sm disabled:opacity-40"
              onClick={() => ask()}
              disabled={loading || !question.trim()}
              aria-label="Send Question"
            >
              <FaPaperPlane className="text-[10px]" />
            </button>
          </div>
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/15 flex items-center gap-2.5 text-xs text-primary">
            <span className="loading loading-spinner loading-xs"></span>
            <span className="font-medium">Searching property data and generating answer…</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-3 rounded-2xl bg-error/10 border border-error/20 text-xs text-error">
            {error}
          </div>
        )}

        {/* Answer Box */}
        {answer && (
          <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between font-bold text-base-content/80 text-[11px] uppercase tracking-wider">
              <span>Answer</span>
              <button
                type="button"
                onClick={() => {
                  setAnswer('')
                  setQuestion('')
                }}
                className="text-[10px] text-base-content/50 hover:text-primary transition-colors flex items-center gap-1 normal-case"
              >
                <FaRotateRight className="text-[9px]" /> Ask another
              </button>
            </div>
            <p className="text-base-content/90 leading-relaxed whitespace-pre-line">{answer}</p>
          </div>
        )}
      </div>
    </div>
  )
}
