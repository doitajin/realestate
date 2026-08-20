/**
 * Central AI configuration resolver (docs/Central-AI-Configuration-Plan.md §7, §18).
 *
 * Resolution order (NEVER merge partial configurations — rule #4):
 *   1. Database `site-settings.ai` when COMPLETE (provider + apiKey, enabled)
 *   2. Environment fallback (AI_PROVIDER / AI_API_KEY / AI_MODEL) when COMPLETE
 *   3. Not configured
 *
 * The resolved apiKey is only used server-side and must never be returned to
 * client code (rule #6). A short-TTL in-memory cache avoids re-reading the
 * global on every request; the cache is invalidated whenever site-settings.ai
 * changes (via `invalidateAICache`, called from the global's afterChange).
 */
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  AI_PROVIDERS,
  DEFAULT_MODELS,
  isAIProvider,
  type AIProvider,
} from './models'
import { AIError } from './errors'

export type AISource = 'database' | 'environment' | 'none'

export interface AISettings {
  enabled: boolean
  provider: AIProvider
  apiKey: string
  model: string
  source: AISource
}

const CACHE_TTL_MS = 30_000
let cache: { value: AISettings | null; at: number } | null = null

export function invalidateAICache() {
  cache = null
}

/**
 * Read the `site-settings.ai` group from the DB. Returns null on any failure
 * (so we fall through to env). Never throws.
 */
async function readDBAIConfig(payloadArg?: any): Promise<{
  enabled: boolean
  provider: AIProvider
  apiKey: string
  model?: string
} | null> {
  try {
    const payload = payloadArg ?? (await getPayload({ config: await config }))
    const settings = await payload
      .findGlobal({ slug: 'site-settings' })
      .catch(() => null)
    const ai = settings?.ai
    if (!ai || typeof ai !== 'object') return null
    return {
      enabled: ai.enabled !== false,
      provider: ai.provider,
      apiKey: ai.aiApiKey ?? '',
      model: ai.model || undefined,
    }
  } catch {
    return null
  }
}

function envConfig(): {
  enabled: boolean
  provider: AIProvider
  apiKey: string
  model?: string
} | null {
  const provider = process.env.AI_PROVIDER
  const apiKey = process.env.AI_API_KEY
  if (!provider || !apiKey || !isAIProvider(provider)) return null
  return {
    enabled: process.env.AI_ENABLED !== 'false',
    provider,
    apiKey,
    model: process.env.AI_MODEL || undefined,
  }
}

/**
 * Resolve the active AI configuration following the strict priority rules.
 * Returns null when neither DB nor env supplies a COMPLETE configuration.
 */
export async function getAISettings(payloadArg?: any): Promise<AISettings | null> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.value
  }

  const db = await readDBAIConfig(payloadArg)
  // DB wins only when COMPLETE and enabled.
  const complete =
    (c: { enabled: boolean; provider: unknown; apiKey: string } | null) =>
      !!c &&
      c.enabled &&
      isAIProvider(c.provider) &&
      typeof c.apiKey === 'string' &&
      c.apiKey.length > 0

  let resolved: AISettings | null = null
  if (complete(db)) {
    resolved = {
      enabled: true,
      provider: db!.provider,
      apiKey: db!.apiKey,
      model: db!.model || DEFAULT_MODELS[db!.provider],
      source: 'database',
    }
  } else if (db && isAIProvider(db.provider) && db.apiKey.length > 0) {
    // DB has provider+key but disabled → treat as disabled, not env fallback.
    if (!db.enabled) {
      resolved = {
        enabled: false,
        provider: db.provider,
        apiKey: db.apiKey,
        model: db.model || DEFAULT_MODELS[db.provider],
        source: 'database',
      }
    }
    // DB present but INCOMPLETE (e.g. provider set, key missing) → do NOT fall
    // back to env (rule #4). resolved stays null below via the else branch.
  }

  if (!resolved) {
    const env = envConfig()
    if (complete(env)) {
      resolved = {
        enabled: true,
        provider: env!.provider,
        apiKey: env!.apiKey,
        model: env!.model || DEFAULT_MODELS[env!.provider],
        source: 'environment',
      }
    }
  }

  cache = { value: resolved, at: Date.now() }
  return resolved
}

export function isAIConfigured(settings: AISettings | null): boolean {
  return !!settings && settings.enabled && settings.apiKey.length > 0
}

export type AIStatus =
  | 'connected'
  | 'disabled'
  | 'not_configured'
  | 'incomplete'
  | 'sdk_missing'
  | 'connection_failed'

/**
 * Status for the admin indicator (docs §14). Performs a minimal live check when
 * a configuration exists. Never returns the key.
 */
export async function getAIStatus(): Promise<{
  status: AIStatus
  provider?: AIProvider
  model?: string
  source?: AISource
  message?: string
}> {
  const settings = await getAISettings()
  if (!settings) {
    // Distinguish "incomplete DB" from "nothing at all".
    const db = await readDBAIConfig()
    if (db && isAIProvider(db.provider) && !db.apiKey) {
      return { status: 'incomplete', provider: db.provider, message: 'API key is missing.' }
    }
    return { status: 'not_configured' }
  }
  if (!settings.enabled) {
    return { status: 'disabled', provider: settings.provider, source: settings.source }
  }
  // Lightweight provider reachable check.
  try {
    const { createProviderModel } = await import('./provider')
    await createProviderModel({
      provider: settings.provider,
      apiKey: settings.apiKey,
      model: settings.model,
    })
    return {
      status: 'connected',
      provider: settings.provider,
      model: settings.model,
      source: settings.source,
    }
  } catch (err) {
    if (err instanceof AIError && err.code === 'AI_PROVIDER_SDK_MISSING') {
      return {
        status: 'sdk_missing',
        provider: settings.provider,
        model: settings.model,
        source: settings.source,
        message: 'Provider SDK not installed.',
      }
    }
    return {
      status: 'connection_failed',
      provider: settings.provider,
      model: settings.model,
      source: settings.source,
      message: 'Unable to initialize the AI provider.',
    }
  }
}

/**
 * Adapter bridge (docs §11 / this plan): copy a COMPLETE DB AI config into
 * process.env so the @mvriu5/payload-ai plugin (which reads <PROVIDER>_API_KEY
 * per request) uses the live database configuration without a redeploy.
 *
 * Called from payload.config onInit AND from site-settings.afterChange, so the
 * database is the live primary source with zero redeploy (rule #12).
 *
 * Note: process.env mutation is valid on a long-running Node server. On
 * serverless it would not propagate — documented limitation (out of scope).
 */
export async function syncAIEnv(payloadArg?: any) {
  const settings = await getAISettings(payloadArg)
  if (!settings || !settings.enabled || !settings.apiKey) return
  const { provider, apiKey, model } = settings
  const envKey = `${provider.toUpperCase()}_API_KEY`
  process.env[envKey] = apiKey
  if (model) process.env[`${provider.toUpperCase()}_MODEL`] = model
  // Normalized aliases the rest of the app can read.
  process.env.AI_PROVIDER = provider
  process.env.AI_API_KEY = apiKey
  process.env.AI_MODEL = model
}

export { AI_PROVIDERS, isAIProvider, DEFAULT_MODELS }
