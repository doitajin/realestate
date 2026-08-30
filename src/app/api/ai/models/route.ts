import { NextResponse } from 'next/server'
import {
  AI_PROVIDERS,
  isAIProvider,
  getMergedModelsForProvider,
  getAllModelsCatalog,
  type AIProvider,
  type ModelOption,
} from '@/lib/ai/models'

export async function GET(request: Request) {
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
    let models: ModelOption[] = getMergedModelsForProvider(targetProvider)
    let refreshed = false

    // Live Web Sync for OpenRouter
    if (refresh && targetProvider === 'openrouter') {
      try {
        const res = await fetch('https://openrouter.ai/api/v1/models', {
          headers: { 'User-Agent': 'RealEstate-AI/1.0' },
          next: { revalidate: 3600 },
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data?.data)) {
            const liveModels: ModelOption[] = data.data.slice(0, 50).map((m: any) => ({
              value: m.id,
              label: `${m.name || m.id}${m.pricing?.prompt === '0' ? ' · free' : ''}`,
              free: m.pricing?.prompt === '0',
            }))

            const existingValues = new Set(models.map((m) => m.value))
            const uniqueLive = liveModels.filter((m) => !existingValues.has(m.value))
            models = [...models, ...uniqueLive]
            refreshed = true
          }
        }
      } catch (err) {
        // Fall back to merged local catalog if network fetch fails
      }
    }

    return NextResponse.json({
      provider: targetProvider,
      models,
      refreshed,
    })
  }

  // All providers catalog
  const catalog = getAllModelsCatalog()
  return NextResponse.json({
    catalog,
    providers: AI_PROVIDERS,
  })
}
