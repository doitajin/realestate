import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { authenticate } from '@/lib/auth'
import { guardRole } from '@/lib/routeGuard'
import {
  AI_PROVIDERS,
  isAIProvider,
  type AIProvider,
  type ModelOption,
} from '@/lib/ai/models'
import { resolveApiKeyFor } from '@/lib/ai/config'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Live model discovery per provider.
 *
 * The AI SDK has no "list models" API for the direct providers — they only take
 * a model id string — so each provider's own REST endpoint is called instead.
 * OpenRouter's catalog is public; every other provider requires its API key,
 * resolved DB-first (Site Settings) then env, so a key saved in the admin works
 * and not only keys present in .env.
 *
 * This is the ONLY source of models: there is no bundled catalog to fall back
 * to any more. When a refresh cannot run the response carries an empty list and
 * a `reason`, and the admin picker explains it instead of quietly offering
 * stale or invented model ids.
 */
interface LiveEndpoint {
  /** Whether the endpoint needs an API key to answer. */
  requiresKey: boolean
  url: (key: string) => string
  headers: (key: string) => Record<string, string>
  parse: (json: any) => ModelOption[]
}

/** Model ids unusable for chat/completion — dropped from the dropdown. */
const NON_CHAT =
  /embed|embedding|tts|whisper|dall-e|transcri|moderation|realtime|image|audio|search/i

const LIVE_ENDPOINTS: Partial<Record<AIProvider, LiveEndpoint>> = {
  openrouter: {
    requiresKey: false,
    url: () => 'https://openrouter.ai/api/v1/models',
    headers: () => ({ 'User-Agent': 'RealEstate-AI/1.0' }),
    parse: (json) =>
      (Array.isArray(json?.data) ? json.data.slice(0, 50) : []).map((m: any) => ({
        value: m.id,
        label: `${m.name || m.id}${m.pricing?.prompt === '0' ? ' · free' : ''}`,
        free: m.pricing?.prompt === '0',
      })),
  },
  google: {
    requiresKey: true,
    url: (key) =>
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
    headers: () => ({}),
    parse: (json) =>
      (Array.isArray(json?.models) ? json.models : [])
        .filter((m: any) => m?.name && m.supportedGenerationMethods?.includes('generateContent'))
        .map((m: any) => {
          const value = String(m.name).replace(/^models\//, '')
          return {
            value,
            label: `${m.displayName || value} (Google API)`,
            free: value.includes('flash'),
          }
        }),
  },
  openai: {
    requiresKey: true,
    url: () => 'https://api.openai.com/v1/models',
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parse: (json) =>
      (Array.isArray(json?.data) ? json.data : [])
        .map((m: any) => (typeof m?.id === 'string' ? m.id : null))
        .filter((id: string | null): id is string => !!id && !NON_CHAT.test(id))
        .map((id: string) => ({ value: id, label: `${id} (OpenAI API)`, free: false })),
  },
  anthropic: {
    requiresKey: true,
    url: () => 'https://api.anthropic.com/v1/models',
    headers: (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01' }),
    parse: (json) =>
      (Array.isArray(json?.data) ? json.data : [])
        .filter((m: any) => typeof m?.id === 'string')
        .map((m: any) => ({
          value: m.id,
          label: `${m.display_name || m.id} (Anthropic API)`,
          free: false,
        })),
  },
  mistral: {
    requiresKey: true,
    url: () => 'https://api.mistral.ai/v1/models',
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
    parse: (json) =>
      (Array.isArray(json?.data) ? json.data : [])
        .map((m: any) => (typeof m?.id === 'string' ? m.id : null))
        .filter((id: string | null): id is string => !!id && !/embed/i.test(id))
        .map((id: string) => ({ value: id, label: `${id} (Mistral API)`, free: false })),
  },
}

export async function GET(request: Request) {
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, request.headers)

  // Admin-only: this handler makes outbound calls using the site's provider API
  // keys, so it must never be reachable by anonymous, customer or agent traffic.
  const denied = guardRole(user, ['admin', 'super_admin'])
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const provider = searchParams.get('provider')
  const refresh = searchParams.get('refresh') === 'true'

  if (provider && !isAIProvider(provider)) {
    return NextResponse.json(
      { error: `Unsupported provider: ${provider}` },
      { status: 400 },
    )
  }

  // Target single provider or all providers
  const targetProvider = provider as AIProvider | null

  if (targetProvider) {
    let models: ModelOption[] = []
    let refreshed = false
    /** Why a refresh did not happen, so the UI can explain it instead of failing silently. */
    let reason: 'no_key' | 'unsupported' | 'fetch_failed' | undefined

    const endpoint = LIVE_ENDPOINTS[targetProvider]

    if (refresh) {
      if (!endpoint) {
        reason = 'unsupported'
      } else {
        const key = endpoint.requiresKey ? await resolveApiKeyFor(targetProvider, payload) : ''

        if (endpoint.requiresKey && !key) {
          reason = 'no_key'
        } else {
          try {
            // Only the keyless public catalog is cached; a URL carrying an API
            // key is never stored in the fetch cache.
            const res = endpoint.requiresKey
              ? await fetch(endpoint.url(key), {
                  headers: endpoint.headers(key),
                  cache: 'no-store',
                })
              : await fetch(endpoint.url(key), {
                  headers: endpoint.headers(key),
                  next: { revalidate: 3600 },
                })

            if (res.ok) {
              const live = endpoint.parse(await res.json())
              if (live.length > 0) {
                const seen = new Set<string>()
                models = live.filter((m) => {
                  if (!m?.value || seen.has(m.value)) return false
                  seen.add(m.value)
                  return true
                })
                refreshed = true
              }
            }
          } catch {
            // Network or parse failure — reported to the UI through `reason`.
          }
          if (!refreshed) reason = 'fetch_failed'
        }
      }
    }

    return NextResponse.json({
      provider: targetProvider,
      models,
      refreshed,
      reason,
    })
  }

  // No provider requested: just advertise which providers are supported.
  // Pass ?provider=… to get that provider's live model list.
  return NextResponse.json({ providers: AI_PROVIDERS })
}
