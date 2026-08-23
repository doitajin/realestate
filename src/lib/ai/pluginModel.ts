/**
 * Central-model bridge for the @ai-stack/payloadcms plugin.
 *
 * The plugin's field-level generation (Compose / Proofread / Translate / Rephrase
 * / Simplify / Expand) uses the model stored on each field's instruction. To make
 * that generation follow the CENTRAL Site Settings → AI provider/model instead of
 * the plugin's hardcoded defaults (gpt-4o-mini / claude-3-5-sonnet), we inject a
 * "central" generation model whose handler resolves the live central config on
 * every call and streams the result with the same protocol the plugin's own
 * handlers use (streamObject + createTextStreamResponse).
 *
 * The central config is resolved per request via getAISettings() (DB is the source
 * of truth, .env is the backup) so changes to Site Settings → AI apply immediately,
 * with no restart.
 */
import { createTextStreamResponse, generateText, jsonSchema, streamObject } from 'ai'
import { createProviderModel } from './provider'
import { getAISettings } from './config'

const TRUNCATED_MARKER = '\0'

interface CentralGenerationModel {
  id: string
  name: string
  fields: string[]
  output: 'audio' | 'file' | 'image' | 'json' | 'text' | 'video'
  generateText?: (prompt: string, system: string) => Promise<string>
  handler?: (prompt: string, options: any) => Promise<any> | Response
}

async function resolveCentralModel() {
  const settings = await getAISettings()
  if (!settings || !settings.enabled || !settings.apiKey) {
    throw new Error(
      'AI is not configured. Set the provider, key and model in Site Settings → AI.',
    )
  }
  return createProviderModel({
    provider: settings.provider,
    apiKey: settings.apiKey,
    model: settings.model,
  })
}

/** Plain-text generation (seed prompts). */
async function centralText(prompt: string, system: string): Promise<string> {
  const model = await resolveCentralModel()
  const { text } = await generateText({ model, prompt, system })
  return text
}

/** Streamed object generation used by the plugin's field-level actions. */
async function centralStreamHandler(prompt: string, options: any): Promise<Response> {
  const model = await resolveCentralModel()
  const streamResult = streamObject({
    maxOutputTokens: options.maxTokens || 5000,
    model,
    prompt,
    schema: jsonSchema(options.schema),
    system: options.system,
    temperature: options.temperature ?? 0.7,
  })
  const textStream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of streamResult.textStream) {
          controller.enqueue(chunk)
        }
        if ((await streamResult.finishReason) === 'length') {
          controller.enqueue(TRUNCATED_MARKER)
        }
        controller.close()
      } catch (error) {
        controller.error(error)
      }
    },
  })
  return createTextStreamResponse({ textStream })
}

/**
 * generationModels option for payloadAiPlugin: the central model first (so field
 * instructions resolve to it), then the plugin's default models (image/voice/video
 * generation keep working when their provider keys are present at boot).
 */
export function centralGenerationModels(defaultModels: unknown[]): CentralGenerationModel[] {
  return [
    {
      id: 'central',
      name: 'Central AI model',
      fields: ['text', 'textarea', 'richText'],
      output: 'text',
      generateText: centralText,
      handler: centralStreamHandler,
    },
    ...(defaultModels as CentralGenerationModel[]),
  ]
}