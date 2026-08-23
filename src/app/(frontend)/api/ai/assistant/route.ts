import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { generateText } from 'ai'
import { getAISettings, isAIConfigured } from '@/lib/ai/config'
import { createProviderModel } from '@/lib/ai/provider'
import { AIError, aiErrorResponse } from '@/lib/ai/errors'
import { getSiteSettings } from '@/lib/siteSettings'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT_BASE =
  'You are a polite, professional real-estate assistant for an Oman property portal. ' +
  'Answer ONLY using the listings provided in the context. If no listing matches the question, ' +
  'say so honestly and suggest the customer browse all properties. Keep answers concise and helpful. ' +
  'Prices are shown in the platform currency. Do not invent listings, prices, or details.'

export async function POST(req: NextRequest) {
  // Central AI configuration (docs §13): resolve through the single resolver so
  // this customer chatbot uses the exact same provider/key/model as every other
  // AI feature. No hardcoded provider/key here.
  const settings = await getAISettings()
  if (!isAIConfigured(settings)) {
    const status = !settings
      ? 'AI_NOT_CONFIGURED'
      : settings.enabled
        ? 'AI_CONFIGURATION_INCOMPLETE'
        : 'AI_DISABLED'
    return NextResponse.json(
      { error: 'AI assistant is not available right now.', code: status },
      { status: 503 },
    )
  }

  let question: unknown
  try {
    const body = await req.json()
    question = body?.question
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (typeof question !== 'string' || question.trim().length === 0) {
    return NextResponse.json({ error: 'question is required' }, { status: 400 })
  }
  if (question.length > 500) {
    return NextResponse.json({ error: 'question too long (max 500 chars)' }, { status: 400 })
  }

  const payload = await getPayload({ config: await config })

  // Platform currency (from site settings) so the assistant states prices in
  // the configured currency instead of a hardcoded OMR.
  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'

  const { docs } = await payload.find({
    collection: 'properties',
    where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
    limit: 25,
    depth: 1,
    locale: 'en',
  })

  const context = (docs as Array<Record<string, any>>)
    .map((p) => {
      const title = typeof p.title === 'string' ? p.title : p.title?.en ?? 'Untitled'
      const short = typeof p.shortDescription === 'string' ? p.shortDescription : p.shortDescription?.en ?? ''
      const location = p.location?.name ? (typeof p.location.name === 'string' ? p.location.name : p.location.name?.en) : 'Oman'
      return `- ${title}: ${short} (${p.purpose ?? 'sale'}, ${p.price ?? '?'} ${p.currency ?? currencyCode}, ${location})`
    })
    .join('\n')

  let answer: string
  try {
    const model = await createProviderModel({
      provider: settings!.provider,
      apiKey: settings!.apiKey,
      model: settings!.model,
    })
    const { text } = await generateText({
      model,
      system: SYSTEM_PROMPT_BASE + ` The platform currency is ${currencyCode}.`,
      prompt: `Available listings:\n${context || '(none published)'}\n\nCustomer question: ${question}`,
      maxOutputTokens: 1200,
    })
    answer = text
  } catch (err) {
    if (err instanceof AIError) {
      return NextResponse.json(aiErrorResponse(err), { status: err.status })
    }
    console.error('[ai/assistant] generation failed:', err)
    return NextResponse.json({ error: 'Failed to generate a response' }, { status: 502 })
  }

  return NextResponse.json({ answer })
}
