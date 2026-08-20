'use client'

import { useState } from 'react'

export function ListingAssistant() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const ask = async () => {
    const q = question.trim()
    if (!q || loading) return
    setLoading(true)
    setError('')
    setAnswer('')
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error ?? 'Something went wrong')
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
    <div className="listing-assistant">
      <h3>Ask about our listings</h3>
      <p className="listing-assistant-hint">
        e.g. “Any 2-bed apartments for sale in Muscat under 100k OMR?”
      </p>
      <textarea
        className="listing-assistant-input"
        rows={2}
        placeholder="Type your question…"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            ask()
          }
        }}
      />
      <button className="btn btn-sm btn-primary" onClick={ask} disabled={loading || !question.trim()}>
        {loading ? 'Thinking…' : 'Ask'}
      </button>

      {error && <p className="listing-assistant-error">{error}</p>}
      {answer && <div className="listing-assistant-answer richtext">{answer}</div>}
    </div>
  )
}
