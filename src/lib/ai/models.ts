/**
 * Provider constants + default models (docs/Central-AI-Configuration-Plan.md §4).
 *
 * There is deliberately NO static model catalog here any more. Provider model
 * lists change constantly, and a hardcoded list always went stale and silently
 * hid newly released models. Models are now discovered live, per provider, by
 * `GET /api/ai/models?provider=…&refresh=true` (see
 * src/app/api/ai/models/route.ts) and rendered by the admin picker
 * src/components/admin/AIModelSelect.tsx.
 *
 * `DEFAULT_MODELS` is the only model knowledge kept in code: it is the fallback
 * used when the admin leaves the model field blank, not a list of choices.
 */

export const AI_PROVIDERS = [
  'google',
  'openai',
  'anthropic',
  'mistral',
  'openrouter',
] as const

export type AIProvider = (typeof AI_PROVIDERS)[number]

export const AI_PROVIDER_LABELS: Record<AIProvider, string> = {
  google: 'Google (Gemini)',
  openai: 'OpenAI',
  anthropic: 'Anthropic (Claude)',
  mistral: 'Mistral',
  openrouter: 'OpenRouter',
}

/**
 * Fallback model per provider, used when the stored model is empty.
 * These are cheap, widely available models — not a curated choice list.
 */
export const DEFAULT_MODELS: Record<AIProvider, string> = {
  google: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-haiku-4-5',
  mistral: 'mistral-small-latest',
  openrouter: 'openrouter/auto',
}

/** Shape returned by /api/ai/models and consumed by the admin model picker. */
export type ModelOption = { value: string; label: string; free: boolean }

export function isAIProvider(value: unknown): value is AIProvider {
  return typeof value === 'string' && (AI_PROVIDERS as readonly string[]).includes(value)
}
