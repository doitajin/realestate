import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { generateText } from 'ai'
import { google } from '@ai-sdk/google'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT =
  'You are a polite, professional real-estate assistant for an Oman property portal. ' +
  'Answer ONLY using the listings provided in the context. If no listing matches the question, ' +
  'say so honestly and suggest the customer browse all properties. Keep answers concise and helpful. ' +
  'Prices are in OMR. Do not invent listings, prices, or details.'

export async function POST(req: NextRequest) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return NextResponse.json({ error: 'AI assistant is not configured' }, { status: 503 })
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
      return `- ${title}: ${short} (${p.purpose ?? 'sale'}, ${p.price ?? '?'} ${p.currency ?? 'OMR'}, ${location})`
    })
    .join('\n')

  let answer: string
  try {
    const { text } = await generateText({
      model: google(process.env.GOOGLE_GENERATIVE_AI_MODEL || 'gemini-2.5-flash'),
      system: SYSTEM_PROMPT,
      prompt: `Available listings:\n${context || '(none published)'}\n\nCustomer question: ${question}`,
      maxOutputTokens: 1200,
    })
    answer = text
  } catch (err) {
    console.error('[ai/assistant] generation failed:', err)
    return NextResponse.json({ error: 'Failed to generate a response' }, { status: 502 })
  }

  return NextResponse.json({ answer })
}
