'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button,
  FieldDescription,
  FieldLabel,
  SelectInput,
  useField,
  useFormFields,
  useLocale,
} from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import { toLabelString } from '@/lib/adminLabel'

/**
 * Dynamic model picker for Site Settings → AI → Model.
 *
 * The built-in select used to show a hardcoded catalog that went stale every
 * time a provider shipped a new model. This component fetches LIVE models from
 * the provider via `/api/ai/models?provider=…&refresh=true` instead, so the
 * admin sees every model the account can actually use — with no code change or
 * redeploy when a provider ships new models.
 *
 * The full live list is shown: nothing is filtered by cost tier. Free models are
 * merely annotated "· free" so the cheapest options stay easy to spot.
 *
 * If the fetch fails, or no API key is configured, the endpoint returns an
 * empty list and a `reason`, so the UI explains it instead of silently offering
 * stale or invented model ids.
 */
type ModelOption = { value: string; label: string; free: boolean }

type FetchResult = {
  provider: string
  models: ModelOption[]
  refreshed: boolean
  reason: string | null
  failed: boolean
}

const AUTO = ''

const AIModelSelect: FieldClientComponent = ({ path, field, readOnly }) => {
  const { value, setValue } = useField<string>({ path: (path ?? '') as string })
  const locale = useLocale()
  const localeCode = (locale as { code?: string } | undefined)?.code

  const fieldMeta = field as unknown as { label?: unknown; required?: boolean }
  const labelText = toLabelString(fieldMeta?.label, localeCode) || 'Model'

  // Sibling field inside the `ai` group; the picker reloads when it changes.
  const provider = useFormFields(([fields]) => {
    const raw = (fields as Record<string, { value?: unknown }> | undefined)?.[
      'ai.provider'
    ]?.value
    return typeof raw === 'string' ? raw : undefined
  }) as string | undefined

  // Stored together with the provider it belongs to, so switching provider never
  // renders another provider's models or a stale error.
  const [result, setResult] = useState<FetchResult | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchModels = useCallback(async (p: string): Promise<FetchResult> => {
    try {
      const res = await fetch(
        `/api/ai/models?provider=${encodeURIComponent(p)}&refresh=true`,
      )
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as {
        models?: ModelOption[]
        refreshed?: boolean
        reason?: string | null
      }
      return {
        provider: p,
        models: Array.isArray(data.models) ? data.models : [],
        refreshed: !!data.refreshed,
        reason: data.reason ?? null,
        failed: false,
      }
    } catch {
      return { provider: p, models: [], refreshed: false, reason: null, failed: true }
    }
  }, [])

  // Auto-load on mount and whenever the provider changes. No setState runs in
  // the effect body itself — the first thing it does is await.
  useEffect(() => {
    if (!provider) return
    let cancelled = false
    void (async () => {
      const next = await fetchModels(provider)
      if (!cancelled) setResult(next)
    })()
    return () => {
      cancelled = true
    }
  }, [provider, fetchModels])

  const onRefresh = async () => {
    if (!provider) return
    setRefreshing(true)
    setResult(await fetchModels(provider))
    setRefreshing(false)
  }

  const current = provider && result?.provider === provider ? result : null
  const models = current?.models ?? []
  const live = current?.refreshed ?? false
  const reason = current?.reason ?? null
  const failed = current?.failed ?? false
  const busy = !!provider && (!current || refreshing)

  const currentValue = typeof value === 'string' ? value : AUTO

  const options = useMemo(() => {
    const list = models.map((m) => ({
      label: `${m.label}${m.free ? ' · free' : ''}`,
      value: m.value,
    }))
    // Never drop a value missing from the fetched list (a custom or previously
    // saved model) — keep it selectable so it cannot be silently lost.
    if (currentValue && !list.some((o) => o.value === currentValue)) {
      list.unshift({ label: `${currentValue} (current)`, value: currentValue })
    }
    return [{ label: '(automatic default)', value: AUTO }, ...list]
  }, [models, currentValue])

  const message = (() => {
    if (!provider) return 'Select a provider to load its models.'
    if (busy) return 'Loading models…'
    if (failed) return `Could not load models for ${provider}.`
    if (live) return `Live models loaded from ${provider}.`
    if (reason === 'no_key')
      return `No API key configured for ${provider}. Add a key above and click Refresh to load live models.`
    if (reason === 'fetch_failed')
      return `Could not reach ${provider}. Check the API key and click Refresh to try again.`
    if (reason === 'unsupported')
      return 'Live model loading is not supported for this provider.'
    return 'No models loaded yet.'
  })()

  return (
    <div className="field-type ai-model-select">
      <FieldLabel label={labelText} required={fieldMeta?.required} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--base, 12px)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <SelectInput
            path={(path ?? '') as string}
            name="aiModel"
            options={options}
            value={currentValue}
            readOnly={readOnly}
            onChange={(next: unknown) => {
              const option = (Array.isArray(next) ? next[0] : next) as
                | { value?: string }
                | null
              setValue((option?.value ?? AUTO) as string)
            }}
          />
        </div>
        <Button
          buttonStyle="subtle"
          size="small"
          onClick={() => void onRefresh()}
          disabled={busy || !provider}
        >
          {busy ? 'Loading…' : 'Refresh'}
        </Button>
      </div>
      <FieldDescription path={(path ?? '') as string} description={message} />
    </div>
  )
}

export default AIModelSelect
