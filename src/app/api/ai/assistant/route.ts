import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { stepCountIs, streamText } from 'ai'
import { getAISettings, isAIConfigured } from '@/lib/ai/config'
import { createProviderModel } from '@/lib/ai/provider'
import { AIError, aiErrorResponse } from '@/lib/ai/errors'
import { buildBookingTools } from '@/lib/ai/tools'
import { getSiteSettings } from '@/lib/siteSettings'
import { searchProperties, isQdrantConfigured } from '@/lib/qdrant'
import { authenticate } from '@/lib/auth'
import { unauthorized } from '@/lib/routeGuard'
import { consumeAiQuota } from '@/lib/ai/quota'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Hard caps so a logged-in user cannot ship an oversized prompt to the paid
// provider. The route additionally trims multi-turn history to the last 4.
const MAX_BODY_BYTES = 64 * 1024
const MAX_MESSAGES = 20
const MAX_MESSAGE_CHARS = 4000

const SYSTEM_PROMPT_BASE =
  'You are a polite, professional real-estate assistant for an Oman property portal. ' +
  'ONLY answer questions related to real estate, properties on this platform, Oman buying/renting procedures, ' +
  'payment plans, or scheduling viewings. ' +
  'If the user asks about anything unrelated (coding, general trivia, recipes, weather, etc.), ' +
  'politely decline in exactly one short sentence: ' +
  '"I can only assist with real estate inquiries and property listings on this platform." ' +
  'Answer ONLY using the listings and property context provided. Do not invent listings, prices, or details. ' +
  'Keep answers concise, factual, and structured with bullet points where helpful. ' +
  'Prices are shown in the platform currency. ' +
  'IMPORTANT: Whenever you mention a specific property by name, always include a clickable markdown link to it using the URL provided in the context. ' +
  'Format links as: [Property Name](/properties/slug). Always do this so users can navigate directly to listings.'

/**
 * Booking capability notice appended to the system prompt. The assistant can
 * now write real records, so it must confirm details and consent before acting.
 */
const BOOKING_INSTRUCTIONS =
  'You can also take action for the user: use the bookViewing tool to request a property viewing, ' +
  'and the createEnquiry tool to send an enquiry to the property agent.\n' +
  'Rules for taking action:\n' +
  '- Only act when the user clearly asked you to (e.g. "book a viewing", "contact the agent"). ' +
  'Never book or send anything speculatively.\n' +
  '- Confirm the details first: which property and the date/time. If anything is ambiguous, ask.\n' +
  '- Dates must be in the future. Convert relative dates ("tomorrow", "next Saturday") using the ' +
  'current date given below, then pass YYYY-MM-DD (plus HH:MM) to the tool.\n' +
  '- For enquiries you MUST obtain explicit agreement to the privacy policy before calling the tool; ' +
  'ask once, plainly, and never set privacyAccepted unless the user clearly agreed.\n' +
  '- After a tool runs, report the outcome in one short sentence including the reference number, ' +
  'and note that a viewing is pending agent confirmation.'

export async function POST(req: NextRequest) {
  // F1 (cost-abuse): only active, fully-authenticated users (incl. customers)
  // may spend provider credits. The proxy IP rate limit still applies on top.
  const contentLength = Number(req.headers.get('content-length') ?? '0')
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Request body too large.' }, { status: 413 })
  }

  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, req.headers)
  if (!user) return unauthorized('Log in to chat with the AI assistant.')

  // F1: per-user daily quota, on top of the login requirement and IP rate limit.
  const quota = await consumeAiQuota(payload, {
    id: (user as any).id,
    role: (user as any)?.role,
  })
  if (!quota.allowed) {
    return NextResponse.json(
      { error: 'Daily AI limit reached. Please try again tomorrow.', code: 'AI_QUOTA_EXCEEDED' },
      { status: 429 },
    )
  }

  // Central AI configuration: resolve through the single resolver so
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

  let messages: Array<{ role: 'user' | 'assistant'; content: string }> | undefined
  let question: string | undefined
  let propertyContext: Record<string, any> | undefined

  try {
    const body = await req.json()
    // Support both multi-turn (messages[]) and legacy single-turn (question) formats
    if (Array.isArray(body?.messages)) {
      if (body.messages.length > MAX_MESSAGES) {
        return NextResponse.json({ error: 'Too many messages.' }, { status: 400 })
      }
      messages = body.messages
    } else if (typeof body?.question === 'string') {
      question = body.question
    }
    if (
      (messages && messages.some((m) => typeof m?.content !== 'string' || m.content.length > MAX_MESSAGE_CHARS)) ||
      (question && question.length > MAX_MESSAGE_CHARS)
    ) {
      return NextResponse.json({ error: 'Message too long.' }, { status: 400 })
    }
    if (body?.propertyContext && typeof body.propertyContext === 'object') {
      propertyContext = body.propertyContext
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  // Validate input
  if (!messages && (!question || question.trim().length === 0)) {
    return NextResponse.json({ error: 'messages or question is required' }, { status: 400 })
  }

  // Platform currency (from site settings)
  const currencyCode = (await getSiteSettings())?.currency?.defaultCurrencyCode || 'OMR'

  // Build context: specific property (listing page) OR semantic search via Qdrant / raw fallback
  let contextBlock = ''

  if (propertyContext) {
    // ── Listing page: use injected property facts ──────────────────────────
    const propertyUrl = propertyContext.slug ? `/properties/${propertyContext.slug}` : null
    contextBlock = `
SPECIFIC PROPERTY CONTEXT (the listing this user is viewing):
- Title: ${propertyContext.title || 'N/A'}${propertyUrl ? ` | URL: ${propertyUrl}` : ''}
- Purpose: ${propertyContext.purpose === 'rent' ? 'For Rent' : 'For Sale'}
- Price: ${propertyContext.price ? `${propertyContext.price} ${propertyContext.currency || currencyCode}` : 'Contact for Price'}
- Location: ${propertyContext.location || 'Oman'}
- Type: ${propertyContext.type || 'Residential'}
- Bedrooms: ${propertyContext.bedrooms ?? 'N/A'} | Bathrooms: ${propertyContext.bathrooms ?? 'N/A'}
- Area: ${propertyContext.area ? `${propertyContext.area} sqft` : 'N/A'}
- Features: ${Array.isArray(propertyContext.features) ? propertyContext.features.join(', ') : 'N/A'}
- Amenities: ${Array.isArray(propertyContext.amenities) ? propertyContext.amenities.join(', ') : 'N/A'}
- Description: ${propertyContext.description || 'Verified luxury property listing in Oman.'}
Answer questions specifically about this property using these facts.${propertyUrl ? ` When referencing this property, always link to it as [${propertyContext.title || 'this property'}](${propertyUrl}).` : ''}
`.trim()
  } else {
    // ── Global chatbot: semantic search via Qdrant OR raw listing fallback ──
    const userQuery = messages
      ? (messages.filter((m) => m.role === 'user').pop()?.content ?? '')
      : (question ?? '')

    let listingLines = ''

    if (isQdrantConfigured() && userQuery) {
      // Semantic search — top 5 most relevant properties from Qdrant
      const results = await searchProperties(userQuery, 5)

      if (results.length > 0) {
        listingLines = results
          .map((p) => {
            const url = p.slug ? `/properties/${p.slug}` : null
            const purposeLabel = p.purpose === 'rent' ? 'For Rent' : 'For Sale'
            const priceLabel = p.price != null ? `${p.price} ${p.currency}` : 'Contact for Price'
            const bedsLabel = p.bedrooms != null ? `${p.bedrooms}BR` : ''
            return `- ${p.title}${url ? ` (URL: ${url})` : ''}: ${p.shortDescription} | ${purposeLabel}, ${priceLabel}${bedsLabel ? `, ${bedsLabel}` : ''}, ${p.location}`
          })
          .join('\n')
        contextBlock = `MOST RELEVANT LISTINGS (semantic search via Qdrant — always link property names):\n${listingLines}`
      } else {
        contextBlock = 'AVAILABLE LISTINGS: No matching properties found for this query. Let the user know and suggest they browse all properties.'
      }
    } else {
      // Fallback: raw Payload query (Qdrant not configured or empty query)
      const { docs } = await payload.find({
        collection: 'properties',
        where: { status: { equals: 'published' }, visibility: { equals: 'public' } },
        limit: 20,
        depth: 1,
        locale: 'en',
      })

      listingLines = (docs as Array<Record<string, any>>)
        .map((p) => {
          const title = typeof p.title === 'string' ? p.title : p.title?.en ?? 'Untitled'
          const short = typeof p.shortDescription === 'string' ? p.shortDescription : p.shortDescription?.en ?? ''
          const location = p.location?.name
            ? typeof p.location.name === 'string'
              ? p.location.name
              : p.location.name?.en
            : 'Oman'
          const slug = p.slug ? `/properties/${p.slug}` : null
          return `- ${title}${slug ? ` (URL: ${slug})` : ''}: ${short} | ${p.purpose ?? 'sale'}, ${p.price ?? '?'} ${p.currency ?? currencyCode}, ${location}`
        })
        .join('\n')

      contextBlock = `AVAILABLE LISTINGS (always link property names using the URL provided):\n${listingLines || '(none published yet)'}`
    }
  }

  try {
    const model = await createProviderModel({
      provider: settings!.provider,
      apiKey: settings!.apiKey,
      model: settings!.model,
    })

    // Booking tools are scoped to this request's authenticated user, so a tool
    // can never create records on behalf of anyone else.
    const tools = buildBookingTools({
      payload,
      user: { id: (user as any).id, email: (user as any)?.email, role: (user as any)?.role },
      headers: req.headers,
    })

    // The model needs "today" to resolve relative dates ("tomorrow", "Saturday").
    const today = new Date().toISOString().slice(0, 10)
    const systemPrompt =
      `${SYSTEM_PROMPT_BASE} The platform currency is ${currencyCode}.\n\n` +
      `${BOOKING_INSTRUCTIONS}\n\nCurrent date (UTC): ${today}.\n\n${contextBlock}`

    // Multi-turn: use messages array, cap to last 4 turns to save tokens
    if (messages) {
      const recentMessages = messages.slice(-4)
      const result = streamText({
        model,
        system: systemPrompt,
        messages: recentMessages,
        tools,
        stopWhen: stepCountIs(5),
        maxOutputTokens: 800,
        temperature: 0.3,
      })
      return result.toTextStreamResponse()
    }

    // Legacy single-turn
    const result = streamText({
      model,
      system: systemPrompt,
      prompt: `Customer question: ${question}`,
      tools,
      stopWhen: stepCountIs(5),
      maxOutputTokens: 800,
      temperature: 0.3,
    })
    return result.toTextStreamResponse()
  } catch (err) {
    if (err instanceof AIError) {
      return NextResponse.json(aiErrorResponse(err), { status: err.status })
    }
    console.error('[ai/assistant] generation failed:', err)
    return NextResponse.json({ error: 'Failed to generate a response' }, { status: 502 })
  }
}
