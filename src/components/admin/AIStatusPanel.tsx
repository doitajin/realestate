'use client'

import React, { useEffect, useState } from 'react'
import { ShimmerEffect } from '@payloadcms/ui'

import { useAdminT, type AdminTranslationKey } from '@/lib/adminI18n'

type AIStatus =
  | 'connected'
  | 'disabled'
  | 'not_configured'
  | 'incomplete'
  | 'sdk_missing'
  | 'connection_failed'

/** Badge text is resolved through the admin catalog, so the map holds keys. */
const STATUS_BADGE: Record<AIStatus, { key: AdminTranslationKey; badge: string }> = {
  connected: { key: 'admin.aiStatus.connected', badge: 'text-success' },
  disabled: { key: 'admin.aiStatus.disabled', badge: 'badge-ghost' },
  not_configured: { key: 'admin.aiStatus.notConfigured', badge: 'text-warning' },
  incomplete: { key: 'admin.aiStatus.incomplete', badge: 'text-warning' },
  sdk_missing: { key: 'admin.aiStatus.sdkMissing', badge: 'text-error' },
  connection_failed: { key: 'admin.aiStatus.connectionFailed', badge: 'text-error' },
}

/**
 * AI status indicator + Test Connection button for the Site Settings → AI tab
 * (docs §14 / §15). Super-admin only. Never displays the API key.
 *
 * `detail.message` and the success message returned by `/api/ai/test-connection`
 * are produced server-side and are passed through verbatim — localising them
 * would require the route handlers to become locale-aware, which is a separate
 * change from localising this panel's own chrome.
 */
export default function AIStatusPanel({ canTest = true }: { canTest?: boolean }) {
  const t = useAdminT()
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
      setTestMsg(
        data.message ?? t(data.ok ? 'admin.aiStatus.testConnected' : 'admin.aiStatus.testFailed'),
      )
      refresh()
    } catch {
      setTestMsg(t('admin.aiStatus.testRequestFailed'))
    } finally {
      setTesting(false)
    }
  }

  const badge = status ? STATUS_BADGE[status] : null

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body gap-2">
        <div className="text-sm font-semibold text-base-content">{t('admin.aiStatus.heading')}</div>
        {badge ? (
          <span className={`badge ${badge.badge} gap-1`}>
            <span className="text-[0.65rem]">●</span>
            {t(badge.key)}
          </span>
        ) : (
          <span className="badge badge-ghost gap-1">
            <span className="text-[0.65rem]">●</span>
            {t('admin.aiStatus.checking')}
          </span>
        )}
        {/* Reserve the provider/key rows while the status request is in flight —
            otherwise the card grows by two lines the moment it resolves. */}
        {!status && (
          <div className="flex flex-col gap-2" aria-hidden>
            <ShimmerEffect height={14} width="60%" />
            <ShimmerEffect height={14} width="35%" />
          </div>
        )}
        {detail.provider && (
          <div className="text-sm text-base-content/80">
            {t('admin.aiStatus.provider')}: <strong>{detail.provider}</strong>
            {detail.model ? ` · ${t('admin.aiStatus.model')}: ${detail.model}` : ''}
            {detail.source ? ` · ${t('admin.aiStatus.source')}: ${detail.source}` : ''}
          </div>
        )}
        {detail.keySource && (
          <div className="text-sm text-base-content/70">
            {detail.keySource === 'env'
              ? t('admin.aiStatus.keyEnv')
              : t('admin.aiStatus.keyDatabase')}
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
            {testing ? t('admin.aiStatus.testing') : t('admin.aiStatus.testConnection')}
          </button>
        )}
        {testMsg && <div className="text-sm text-base-content/80">{testMsg}</div>}
      </div>
    </div>
  )
}
