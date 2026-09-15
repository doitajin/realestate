/**
 * Provider factory (docs/Central-AI-Configuration-Plan.md §8).
 *
 * Single server-side abstraction that turns a resolved (provider, apiKey, model)
 * into a Vercel AI SDK `LanguageModel`. Provider-specific SDK imports are lazy so
 * selecting a provider whose SDK is missing degrades to a controlled error
 * instead of crashing the app (rule #15 / §9).
 *
 * This is the ONLY place that knows about concrete `@ai-sdk/*` packages.
 */
import type { LanguageModel } from 'ai'
import type { AIProvider } from './models'
import { AIError } from './errors'

export interface ResolvedAIKey {
  provider: AIProvider
  apiKey: string
  model: string
}

/**
 * API keys travel in HTTP headers, which are Latin-1. A key holding anything
 * else — the admin display mask is sixteen `•` (U+2022) — makes `fetch` throw
 *   TypeError: Cannot convert argument to a ByteString because the character at
 *   index 0 has a value of 8226 which is greater than 255
 * which says nothing about the real problem. Fail here instead, with a message
 * that names the cause and never echoes the key itself.
 */
function assertHeaderSafeKey(apiKey: string): void {
  if (/[^\u0000-\u00ff]/.test(apiKey)) {
    throw new AIError(
      'AI_AUTHENTICATION_FAILED',
      'The configured API key contains characters that cannot be sent in an HTTP header (it looks like the admin display mask rather than a key). Re-enter the API key.',
    )
  }
}

/**
 * Build a LanguageModel for the given provider + key.
 * Throws AIError(AI_PROVIDER_SDK_MISSING) if the SDK cannot be imported.
 */
export async function createProviderModel({
  provider,
  apiKey,
  model,
}: ResolvedAIKey): Promise<LanguageModel> {
  assertHeaderSafeKey(apiKey)
  switch (provider) {
    case 'google': {
      const mod = await import('@ai-sdk/google').catch(() => null)
      if (!mod?.createGoogleGenerativeAI) {
        throw new AIError('AI_PROVIDER_SDK_MISSING')
      }
      return mod.createGoogleGenerativeAI({ apiKey })(model)
    }
    case 'openai': {
      const mod = await import('@ai-sdk/openai').catch(() => null)
      if (!mod?.createOpenAI) {
        throw new AIError('AI_PROVIDER_SDK_MISSING')
      }
      return mod.createOpenAI({ apiKey })(model)
    }
    case 'anthropic': {
      const mod = await import('@ai-sdk/anthropic').catch(() => null)
      if (!mod?.createAnthropic) {
        throw new AIError('AI_PROVIDER_SDK_MISSING')
      }
      return mod.createAnthropic({ apiKey })(model)
    }
    case 'mistral': {
      const mod = await import('@ai-sdk/mistral').catch(() => null)
      if (!mod?.createMistral) {
        throw new AIError('AI_PROVIDER_SDK_MISSING')
      }
      return mod.createMistral({ apiKey })(model)
    }
    case 'openrouter': {
      const mod = await import('@openrouter/ai-sdk-provider').catch(() => null)
      if (!mod?.createOpenRouter) {
        throw new AIError('AI_PROVIDER_SDK_MISSING')
      }
      return mod.createOpenRouter({ apiKey })(model)
    }
    default:
      throw new AIError('AI_PROVIDER_UNSUPPORTED')
  }
}
