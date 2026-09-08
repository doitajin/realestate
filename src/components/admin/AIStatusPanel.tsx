'use client'

import React, { useEffect, useState } from 'react'

type AIStatus =
  | 'connected'
  | 'disabled'
  | 'not_configured'
  | 'incomplete'
  | 'sdk_missing'
  | 'connection_failed'

const STATUS_BADGE: Record<AIStatus, { text: string; badge: string }> = {
  connected: { text: 'Connected', badge: 'text-success' },
  disabled: { text: 'Disabled', badge: 'badge-ghost' },
  not_configured: { text: 'Not Configured', badge: 'text-warning' },
  incomplete: { text: 'Configuration Incomplete', badge: 'text-warning' },
  sdk_missing: { text: 'Provider SDK Missing', badge: 'text-error' },
  connection_failed: { text: 'Connection Failed', badge: 'text-error' },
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
      ; (async () => {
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

  const badge = status ? STATUS_BADGE[status] : null

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-2">
        <div className="text-sm font-semibold text-base-content">AI Configuration Status</div>
        {badge ? (
          <span className={`badge ${badge.badge} gap-1`}>
            <span className="text-[0.65rem]">●</span>
            {badge.text}
          </span>
        ) : (
          <span className="badge badge-ghost gap-1">
            <span className="text-[0.65rem]">●</span>
            Checking…
          </span>
        )}
        {detail.provider && (
          <div className="text-sm text-base-content/80">
            Provider: <strong>{detail.provider}</strong>
            {detail.model ? ` · Model: ${detail.model}` : ''}
            {detail.source ? ` · Source: ${detail.source}` : ''}
          </div>
        )}
        {detail.keySource && (
          <div className="text-sm text-base-content/70">
            {detail.keySource === 'env'
              ? 'API key: .env backup (no key stored in the database)'
              : 'API key: stored in the database'}
          </div>
        )}
        {detail.message && (
          <div className="text-sm text-base-content/70">{detail.message}</div>
        )}
        {canTest && (
          <button
            type="button"
            className="btn btn-outline btn-sm mt-1 w-fit"
            onClick={test}
            disabled={testing}
          >
            {testing ? 'Testing…' : 'Test Connection'}
          </button>
        )}
        {testMsg && <div className="text-sm text-base-content/80">{testMsg}</div>}
      </div>
    </div>
  )
}
