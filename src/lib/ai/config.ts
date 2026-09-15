/**
 * Central AI configuration resolver (docs/Central-AI-Configuration-Plan.md §7, §18).
 *
 * Resolution order (DB is the source of truth; .env is only a backup):
 *   1. Database `site-settings.ai` with a valid provider → its own key wins;
 *      when the key is missing the .env key is used as BACKUP (keySource 'env').
 *   2. Environment fallback (AI_PROVIDER / AI_API_KEY / AI_MODEL) only when the
 *      DB carries no AI configuration at all.
 *   3. Not configured
 *
 * The resolved apiKey is only used server-side and must never be returned to
 * client code (rule #6). A short-TTL in-memory cache avoids re-reading the
 * global on every request; the cache is invalidated whenever site-settings.ai
 * changes (via `invalidateAICache`, called from the global's afterChange).
 */
import { getPayload } from 'payload'
import config from '@/payload.config'
import { AI_KEY_MASK, decryptSecret } from './crypto'
import {
  AI_PROVIDERS,
  DEFAULT_MODELS,
  isAIProvider,
  type AIProvider,
} from './models'
import { AIError } from './errors'

export type AISource = 'database' | 'environment' | 'none'

export type AIKeySource = 'db' | 'env'

export interface AISettings {
  enabled: boolean
  provider: AIProvider
  apiKey: string
  model: string
  source: AISource
  /** Where the resolved apiKey came from. When 'env', the .env key is the backup. */
  keySource: AIKeySource
}

const CACHE_TTL_MS = 30_000
let cache: { value: AISettings | null; at: number } | null = null

export function invalidateAICache() {
  cache = null
}

/**
 * Why a stored key could not be used, so the admin gets a diagnosis instead of
 * an opaque provider error. `null` means the key is fine (or genuinely absent).
 */
export type StoredKeyProblem = 'mask' | 'unreadable' | null

/**
 * Read the `site-settings.ai` group from the DB. Returns null on any failure
 * (so we fall through to env). Never throws.
 *
 * The stored value is AES-256-GCM ciphertext, so it MUST be decrypted here —
 * this is the only place a key enters the app, and passing the ciphertext on
 * would send `iv:tag:ct` to the provider as the credential. Two failure modes
 * are normalised to "no key" and reported through `keyProblem` rather than
 * being sent:
 *
 *   • the admin display mask (`AI_KEY_MASK`) — a bullet is U+2022, which `fetch`
 *     refuses as a header value ("Cannot convert argument to a ByteString …
 *     value of 8226"). It reached the column through a re-save bug in the
 *     global's beforeChange hook; it must never be read as a credential.
 *   • an undecryptable value — PAYLOAD_SECRET was rotated, or the value was
 *     written by something other than `encryptSecret`.
 */
async function readDBAIConfig(payloadArg?: any): Promise<{
  enabled: boolean
  provider: AIProvider
  apiKey: string
  model?: string
  keyProblem: StoredKeyProblem
} | null> {
  try {
    const payload = payloadArg ?? (await getPayload({ config: await config }))
    const settings = await payload
      .findGlobal({ slug: 'site-settings' })
      .catch(() => null)
    const ai = settings?.ai
    if (!ai || typeof ai !== 'object') return null

    const stored = typeof ai.aiApiKey === 'string' ? ai.aiApiKey : ''
    let apiKey = ''
    let keyProblem: StoredKeyProblem = null
    if (stored === AI_KEY_MASK) {
      keyProblem = 'mask'
    } else if (stored) {
      try {
        apiKey = decryptSecret(stored)
      } catch {
        keyProblem = 'unreadable'
      }
    }

    return {
      enabled: ai.enabled !== false,
      provider: ai.provider,
      apiKey,
      model: ai.model || undefined,
      keyProblem,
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

// Per-provider env var names, mirroring the @ai-stack/payloadcms plugin's runtime
// (resolveProviderConfig) so the DB config and the plugin agree on the same
// backup sources.
const PROVIDER_ENV_KEY: Record<AIProvider, string> = {
  google: 'GOOGLE_GENERATIVE_AI_API_KEY',
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
}

const PROVIDER_ENV_MODEL: Record<AIProvider, string> = {
  google: 'GOOGLE_GENERATIVE_AI_MODEL',
  openai: 'OPENAI_MODEL',
  anthropic: 'ANTHROPIC_MODEL',
  mistral: 'MISTRAL_MODEL',
  openrouter: 'OPENROUTER_MODEL',
}

/**
 * Backup API key for a provider from the environment. Prefers the generic
 * AI_API_KEY, then the provider-specific <PROVIDER>_API_KEY. Returns '' when
 * neither is set. Used by the resolver and surfaced in the admin UI.
 */
export function envApiKeyFor(provider: AIProvider): string {
  return process.env.AI_API_KEY || process.env[PROVIDER_ENV_KEY[provider]] || ''
}

/** Backup model for a provider: AI_MODEL, then <PROVIDER>_MODEL, then default. */
export function envModelFor(provider: AIProvider): string {
  return (
    process.env.AI_MODEL ||
    process.env[PROVIDER_ENV_MODEL[provider]] ||
    DEFAULT_MODELS[provider]
  )
}

/**
 * Best available API key for a provider: DB first, environment as backup.
 *
 * Site Settings stores a SINGLE (provider, key) pair, so its key is only valid
 * for the provider it was saved against — never send a Google key to OpenAI.
 * When the DB key belongs to a different provider (or is empty) we fall back to
 * `envApiKeyFor`, matching the resolver's own priority rules.
 *
 * Returns '' when no key can be found; callers must treat that as "cannot
 * authenticate" rather than sending an unauthenticated request.
 */
export async function resolveApiKeyFor(
  provider: AIProvider,
  payloadArg?: any,
): Promise<string> {
  const db = await readDBAIConfig(payloadArg)
  if (db && db.provider === provider && db.apiKey) return db.apiKey
  return envApiKeyFor(provider)
}

/**
 * Resolve the active AI configuration following the strict priority rules.
 *
 *  1. Database `site-settings.ai` when it sets a valid provider. Its own key is
 *     used when present; otherwise the .env key is the BACKUP (keySource 'env').
 *  2. Environment fallback (AI_PROVIDER / AI_API_KEY) only when the DB carries
 *     no AI config at all.
 *
 * The DB always decides provider + model; .env only ever supplies a missing key
 * (or a complete config when no DB config exists). Returns null when no complete
 * configuration can be assembled.
 */
export async function getAISettings(payloadArg?: any): Promise<AISettings | null> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.value
  }

  const db = await readDBAIConfig(payloadArg)

  let resolved: AISettings | null = null

  if (db && isAIProvider(db.provider)) {
    // DB provider/model decide; .env supplies the key only as backup.
    const key = db.apiKey || envApiKeyFor(db.provider)
    const model = db.model || envModelFor(db.provider)
    const keySource: AIKeySource = db.apiKey ? 'db' : 'env'
    if (db.enabled && key.length > 0) {
      resolved = {
        enabled: true,
        provider: db.provider,
        apiKey: key,
        model,
        source: 'database',
        keySource,
      }
    } else if (!db.enabled) {
      // DB explicitly disabled → disabled, never silently env-backed.
      resolved = {
        enabled: false,
        provider: db.provider,
        apiKey: key,
        model,
        source: 'database',
        keySource,
      }
    }
    // DB present, enabled, but no key in DB or .env → incomplete; resolved
    // stays null and we do NOT fall back to an env provider (rule #4).
  }

  if (!resolved) {
    const env = envConfig()
    if (env) {
      resolved = {
        enabled: env.enabled,
        provider: env.provider,
        apiKey: env.apiKey,
        model: env.model || DEFAULT_MODELS[env.provider],
        source: 'environment',
        keySource: 'env',
      }
    }
  }

  cache = { value: resolved, at: Date.now() }
  return resolved
}

export function isAIConfigured(settings: AISettings | null): boolean {
  return !!settings && settings.enabled && settings.apiKey.length > 0
}

export function isAIPluginConfigured(): boolean {
  return (
    process.env.AI_PLUGIN_ENABLED === 'true' &&
    Boolean(
      process.env.AI_API_KEY ||
        process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        process.env.OPENAI_API_KEY ||
        process.env.ANTHROPIC_API_KEY ||
        process.env.MISTRAL_API_KEY ||
        process.env.OPENROUTER_API_KEY,
    )
  )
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
  keySource?: AIKeySource
  message?: string
}> {
  const settings = await getAISettings()
  if (!settings) {
    // Distinguish "incomplete DB" from "nothing at all".
    const db = await readDBAIConfig()
    if (db && isAIProvider(db.provider) && !db.apiKey) {
      return {
        status: 'incomplete',
        provider: db.provider,
        message:
          db.keyProblem === 'mask'
            ? 'The stored API key is the admin display mask, not a real key. Re-enter the key below.'
            : db.keyProblem === 'unreadable'
              ? 'The stored API key cannot be decrypted (PAYLOAD_SECRET may have changed). Re-enter the key below.'
              : 'API key is missing. Set one below or add AI_API_KEY to the .env file.',
      }
    }
    return { status: 'not_configured' }
  }
  if (!settings.enabled) {
    return {
      status: 'disabled',
      provider: settings.provider,
      model: settings.model,
      source: settings.source,
      keySource: settings.keySource,
    }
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
      keySource: settings.keySource,
    }
  } catch (err) {
    if (err instanceof AIError && err.code === 'AI_PROVIDER_SDK_MISSING') {
      return {
        status: 'sdk_missing',
        provider: settings.provider,
        model: settings.model,
        source: settings.source,
        keySource: settings.keySource,
        message: 'Provider SDK not installed.',
      }
    }
    return {
      status: 'connection_failed',
      provider: settings.provider,
      model: settings.model,
      source: settings.source,
      keySource: settings.keySource,
      message: 'Unable to initialize the AI provider.',
    }
  }
}

/**
 * Adapter bridge (docs §11 / this plan): copy a COMPLETE DB AI config into
 * process.env so the @ai-stack/payloadcms plugin (which reads <PROVIDER>_API_KEY
 * at boot) uses the database configuration on the next restart.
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
  // Provider-specific vars the payload-ai plugin's runtime reads per request
  // (runtime.js): <PROVIDER>_API_KEY / <PROVIDER>_MODEL.
  process.env[PROVIDER_ENV_KEY[provider]] = apiKey
  if (model) process.env[PROVIDER_ENV_MODEL[provider]] = model
  // Normalized aliases the rest of the app can read.
  process.env.AI_PROVIDER = provider
  process.env.AI_API_KEY = apiKey
  process.env.AI_MODEL = model
}

export { AI_PROVIDERS, isAIProvider, DEFAULT_MODELS }
