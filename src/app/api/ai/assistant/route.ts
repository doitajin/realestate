import { streamText } from 'ai'
import { getAISettings } from '@/lib/ai/config'
import { createProviderModel } from '@/lib/ai/provider'

export async function POST(req: Request) {
  try {
    const { messages, propertyContext } = await req.json().catch(() => ({}))

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages array is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const settings = await getAISettings()
    if (!settings || !settings.enabled || !settings.apiKey) {
      return new Response(
        JSON.stringify({
          error: 'AI assistant is not configured. Please enable AI and set an API key in Site Settings.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const model = await createProviderModel({
      provider: settings.provider,
      apiKey: settings.apiKey,
      model: settings.model,
    })

    // Property-specific facts if provided (when on a property details page)
    let contextInstructions = ''
    if (propertyContext && typeof propertyContext === 'object') {
      contextInstructions = `
You are currently helping a client with this SPECIFIC PROPERTY:
- Title: ${propertyContext.title || 'N/A'}
- Purpose: ${propertyContext.purpose === 'rent' ? 'For Rent' : 'For Sale'}
- Price: ${propertyContext.price ? `${propertyContext.price} ${propertyContext.currency || 'OMR'}` : 'Contact for Price'}
- Location: ${propertyContext.location || 'Oman'}
- Property Type: ${propertyContext.type || 'Residential'}
- Bedrooms: ${propertyContext.bedrooms ?? 'N/A'} | Bathrooms: ${propertyContext.bathrooms ?? 'N/A'}
- Built-up Area: ${propertyContext.area ? `${propertyContext.area} sqft / sqm` : 'N/A'}
- Key Features: ${Array.isArray(propertyContext.features) ? propertyContext.features.join(', ') : 'Modern luxury finishes'}
- Amenities: ${Array.isArray(propertyContext.amenities) ? propertyContext.amenities.join(', ') : 'Standard residential amenities'}
- Description: ${propertyContext.description || 'Verified luxury property listing in Oman.'}

STRICT RULE FOR THIS LISTING: Answer questions specifically using the facts above.
`
    }

    const systemPrompt = `
You are the dedicated Real Estate AI Advisor for the Sultanate of Oman verified property portal.

${contextInstructions}

STRICT OPERATING RULES:
1. ONLY answer questions related to real estate, properties on this platform, developments, locations in Oman, buying/renting procedures, mortgage/payment plans, or scheduling viewings.
2. REJECT ALL OFF-TOPIC QUESTIONS: If the user asks about anything unrelated to real estate, properties, or this platform (e.g. coding, math, general trivia, recipes, sports, weather elsewhere, general AI chat), you MUST politely and concisely decline in exactly one short sentence:
   "I can only assist with real estate inquiries and property listings on this platform. How may I help you with our properties today?"
3. CONSERVE TOKENS: Keep all answers concise, factual, direct, and structured (use bullet points and bold highlights). Never write long philosophical intros or unnecessary pleasantries.
4. If a user asks to book a viewing or contact an agent, guide them to use the "Schedule Viewing" button or Enquiry form on the page.
`.trim()

    // Keep only the last 4 messages to save prompt tokens
    const recentMessages = messages.slice(-4).map((m: any) => ({
      role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: String(m.content || ''),
    }))

    const result = streamText({
      model,
      system: systemPrompt,
      messages: recentMessages,
      maxOutputTokens: 400,
      temperature: 0.3,
    })

    return result.toTextStreamResponse()
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error?.message || 'Failed to process AI assistant request.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )
  }
}
