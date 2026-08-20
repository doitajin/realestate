'use client'

import React, { useEffect, useState } from 'react'

type AIStatus =
  | 'connected'
  | 'disabled'
  | 'not_configured'
  | 'incomplete'
  | 'sdk_missing'
  | 'connection_failed'

const LABELS: Record<AIStatus, { text: string; color: string }> = {
  connected: { text: '● Connected', color: '#12815a' },
  disabled: { text: '● Disabled', color: '#6b7280' },
  not_configured: { text: '● Not Configured', color: '#b45309' },
  incomplete: { text: '● Configuration Incomplete', color: '#b45309' },
  sdk_missing: { text: '● Provider SDK Missing', color: '#b42318' },
  connection_failed: { text: '● Connection Failed', color: '#b42318' },
}

/**
 * AI status indicator + Test Connection button for the Site Settings → AI tab
 * (docs §14 / §15). Super-admin only. Never displays the API key.
 */
export default function AIStatusPanel({ canTest = true }: { canTest?: boolean }) {
  const [status, setStatus] = useState<AIStatus | null>(null)
  const [detail, setDetail] = useState<{
    provider?: string
    model?: string
    source?: string
    keySource?: string
    message?: string
  }>({})
  const [testing, setTesting] = useState(false)
  const [testMsg, setTestMsg] = useState<string | null>(null)

  const applyStatus = (data: any) => {
    setStatus(data.status ?? null)
    setDetail({
      provider: data.provider,
      model: data.model,
      source: data.source,
      keySource: data.keySource,
      message: data.message,
    })
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetch('/api/ai/status').catch(() => null)
        if (!active || !res || !res.ok) return
        applyStatus(await res.json())
      } catch {
        /* ignore */
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const refresh = async () => {
    try {
      const res = await fetch('/api/ai/status').catch(() => null)
      if (!res || !res.ok) return
      applyStatus(await res.json())
    } catch {
      /* ignore */
    }
  }

  const test = async () => {
    setTesting(true)
    setTestMsg(null)
    try {
      const res = await fetch('/api/ai/test-connection', { method: 'POST' })
      const data = await res.json()
      setTestMsg(data.message ?? (data.ok ? 'Connected.' : 'Failed.'))
      refresh()
    } catch {
      setTestMsg('Test request failed.')
    } finally {
      setTesting(false)
    }
  }

  const label = status ? LABELS[status] : null

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius, 10px)',
        border: '1px solid var(--border-color, #e5e7eb)',
        background: 'var(--surface-2, #f8fafc)',
      }}
    >
      <div style={{ fontWeight: 600 }}>AI Configuration Status</div>
      <div style={{ color: label?.color ?? '#6b7280', fontWeight: 600 }}>
        {label?.text ?? '● Checking…'}
      </div>
      {detail.provider && (
        <div style={{ fontSize: '0.85rem' }}>
          Provider: <strong>{detail.provider}</strong>
          {detail.model ? ` · Model: ${detail.model}` : ''}
          {detail.source ? ` · Source: ${detail.source}` : ''}
        </div>
      )}
      {detail.keySource && (
        <div style={{ fontSize: '0.85rem', color: detail.keySource === 'env' ? '#92400e' : 'var(--text-muted, #6b7280)' }}>
          {detail.keySource === 'env'
            ? 'API key: .env backup (no key stored in the database)'
            : 'API key: stored in the database'}
        </div>
      )}
      {detail.message && (
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted, #6b7280)' }}>{detail.message}</div>
      )}
      {canTest && (
        <button
          type="button"
          className="btn btn-sm btn-outline"
          onClick={test}
          disabled={testing}
          style={{ alignSelf: 'flex-start' }}
        >
          {testing ? 'Testing…' : 'Test Connection'}
        </button>
      )}
      {testMsg && <div style={{ fontSize: '0.85rem' }}>{testMsg}</div>}
    </div>
  )
}
