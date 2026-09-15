import { NextRequest, NextResponse } from 'next/server'
import type { User } from 'payload'
import { getAISettings, getAIStatus, isAIConfigured } from '@/lib/ai/config'
import { createProviderModel } from '@/lib/ai/provider'
import { AIError, aiErrorResponse } from '@/lib/ai/errors'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Server-side Test Connection (docs §15). Super-admin only. Performs a minimal
 * provider round-trip and returns safe diagnostics. Never returns the API key.
 */
export async function POST(req: NextRequest) {
  // Minimal auth check (route is server-side; the admin UI sends the session cookie).
  const { getPayload } = await import('payload')
  const config = (await import('@/payload.config')).default
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user || (user as User).role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const settings = await getAISettings()
  if (!isAIConfigured(settings)) {
    const status = await getAIStatus()
    return NextResponse.json(
      {
        ok: false,
        status: status.status,
        provider: status.provider,
        // `status.message` is the specific diagnosis (missing key, the admin
        // display mask stored as the key, undecryptable value); fall back to
        // the generic copy only when it has nothing more to say.
        message:
          status.message ??
          (status.status === 'incomplete'
            ? 'The AI configuration is incomplete (provider set but no API key). Set a key below or add AI_API_KEY to the .env file.'
            : 'AI is not configured. Set a provider and API key under Site Settings → AI.'),
      },
      { status: 400 },
    )
  }

  try {
    const model = await createProviderModel({
      provider: settings!.provider,
      apiKey: settings!.apiKey,
      model: settings!.model,
    })
    // Minimal, cheap generation to verify auth + connectivity.
    const { generateText } = await import('ai')
    await generateText({
      model,
      prompt: 'Reply with the single word: OK',
      maxOutputTokens: 8,
    })
    return NextResponse.json({
      ok: true,
      provider: settings!.provider,
      model: settings!.model,
      source: settings!.source,
      message: `AI connection successful. Provider: ${settings!.provider}, Model: ${settings!.model}.`,
    })
  } catch (err) {
    if (err instanceof AIError) {
      return NextResponse.json(
        {
          ok: false,
          provider: settings!.provider,
          message: aiErrorResponse(err).error,
        },
        { status: 200 },
      )
    }
    console.error('[ai/test-connection] failed:', err)
    return NextResponse.json(
      {
        ok: false,
        provider: settings!.provider,
        message:
          'Unable to connect to the configured AI provider. Check the API key, model, provider SDK, and provider account.',
      },
      { status: 200 },
    )
  }
}
