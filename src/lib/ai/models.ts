/**
 * Provider constants + default models (docs/Central-AI-Configuration-Plan.md §4).
 * Default model values mirror the plugin's defaults so a blank model field
 * resolves to a sensible per-provider default.
 *
 * Curated FREE_MODELS catalog (Aug 2026, web-verified): cost-first list of the
 * latest free-tier / free-to-start models per provider. `free: true` means the
 * model is available at $0 on the provider's free/experiment tier; `free: false`
 * means it is paid but very low cost (cheapest option for that provider).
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
 * Cost-first defaults: the cheapest free/low-cost model per provider.
 * A super admin can still upgrade to a paid model via the dropdown.
 */
export const DEFAULT_MODELS: Record<AIProvider, string> = {
  google: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-haiku-4-5',
  mistral: 'mistral-small-latest',
  openrouter: 'openrouter/auto',
}

/**
 * Curated, free-first model catalog per provider (Aug 2026).
 * `free: true`  → $0 on the provider's free/experiment tier.
 * `free: false` → paid but the cheapest available option.
 */
export const FREE_MODELS: Record<AIProvider, { value: string; label: string; free: boolean }[]> = {
  google: [
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (free tier)', free: true },
    { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (free tier)', free: true },
    { value: 'gemini-3-flash', label: 'Gemini 3 Flash (free tier)', free: true },
    { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (free tier)', free: true },
  ],
  openai: [
    { value: 'gpt-4.1-mini', label: 'GPT-4.1 Mini (low-cost)', free: false },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (low-cost)', free: false },
  ],
  anthropic: [
    { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 (cheapest Claude)', free: false },
    { value: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', free: false },
    { value: 'claude-opus-4-5', label: 'Claude Opus 4.5', free: false },
  ],
  mistral: [
    { value: 'mistral-small-latest', label: 'Mistral Small (free experiment tier)', free: true },
    { value: 'mistral-large-latest', label: 'Mistral Large', free: false },
  ],
  openrouter: [
    { value: 'openrouter/auto', label: 'OpenRouter Auto (routes to free)', free: true },
    { value: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B (free)', free: true },
    { value: 'openai/gpt-oss-20b:free', label: 'GPT-OSS 20B (free)', free: true },
    { value: 'meta-llama/llama-4-scout:free', label: 'Llama 4 Scout (free, 10M ctx)', free: true },
    { value: 'deepseek/deepseek-r1:free', label: 'DeepSeek R1 (free, reasoning)', free: true },
    { value: 'qwen/qwen3-coder:free', label: 'Qwen3 Coder (free)', free: true },
  ],
}

import customModelsConfig from '@/config/ai-models.json'

export type ModelOption = { value: string; label: string; free: boolean }

export function getMergedModelsForProvider(provider: AIProvider): ModelOption[] {
  const base = FREE_MODELS[provider] || []
  const custom = (customModelsConfig as Record<string, ModelOption[]>)?.[provider] || []
  const existingValues = new Set(base.map((m) => m.value))
  const uniqueCustom = custom.filter((m) => m && typeof m.value === 'string' && !existingValues.has(m.value))
  return [...base, ...uniqueCustom]
}

export function getAllModelsCatalog(): Record<AIProvider, ModelOption[]> {
  const result = {} as Record<AIProvider, ModelOption[]>
  for (const provider of AI_PROVIDERS) {
    result[provider] = getMergedModelsForProvider(provider)
  }
  return result
}

/** Flat set of every known valid model value across all providers (including custom models). */
export function getKnownModelsSet(): Set<string> {
  const catalog = getAllModelsCatalog()
  return new Set(Object.values(catalog).flatMap((list) => list.map((m) => m.value)))
}

export const KNOWN_MODELS: Set<string> = getKnownModelsSet()

export function isAIProvider(value: unknown): value is AIProvider {
  return typeof value === 'string' && (AI_PROVIDERS as readonly string[]).includes(value)
}

export function isKnownModel(value: string): boolean {
  if (!value || typeof value !== 'string') return false
  if (KNOWN_MODELS.has(value)) return true
  // Allow custom format model strings (e.g. provider/model or valid model IDs)
  return value.trim().length > 0
}
