/**
 * Provider constants + default models (docs/Central-AI-Configuration-Plan.md §4).
 * Default model values mirror the plugin's defaults so a blank model field
 * resolves to a sensible per-provider default.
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

export const DEFAULT_MODELS: Record<AIProvider, string> = {
  google: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-sonnet-4-5',
  mistral: 'mistral-large-latest',
  openrouter: 'openrouter/auto',
}

export function isAIProvider(value: unknown): value is AIProvider {
  return typeof value === 'string' && (AI_PROVIDERS as readonly string[]).includes(value)
}
