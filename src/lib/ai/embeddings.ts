/**
 * Embeddings utility — generates a float32 vector for a text string using
 * the configured AI provider's embeddings API via Vercel AI SDK.
 *
 * Supported providers:
 *   google  → text-embedding-004 (768-dim)
 *   openai  → text-embedding-3-small (1536-dim)
 *   others  → returns null (Qdrant integration gracefully disabled)
 *
 * Returns null on any failure so callers can fall back to raw listing injection.
 */

import { embed } from 'ai'
import type { AISettings } from './config'

/** Dimension of the embedding vector for each provider */
export const EMBEDDING_DIMS: Record<string, number> = {
  google: 768,
  openai: 1536,
}

/**
 * Generate a float embedding vector for the given text using the
 * provider resolved from AISettings.
 * Returns null if the provider doesn't support embeddings or on any error.
 */
export async function generateEmbedding(
  text: string,
  settings: Pick<AISettings, 'provider' | 'apiKey'>,
): Promise<number[] | null> {
  if (!text.trim()) return null

  try {
    switch (settings.provider) {
      case 'google': {
        const mod = await import('@ai-sdk/google').catch(() => null)
        if (!mod?.createGoogleGenerativeAI) return null
        const google = mod.createGoogleGenerativeAI({ apiKey: settings.apiKey })
        const { embedding } = await embed({
          model: google.textEmbeddingModel('text-embedding-004'),
          value: text,
        })
        return embedding
      }
      case 'openai': {
        const mod = await import('@ai-sdk/openai').catch(() => null)
        if (!mod?.createOpenAI) return null
        const openai = mod.createOpenAI({ apiKey: settings.apiKey })
        const { embedding } = await embed({
          model: openai.textEmbeddingModel('text-embedding-3-small'),
          value: text,
        })
        return embedding
      }
      default:
        // Anthropic, Mistral, OpenRouter don't have dedicated embedding models in AI SDK
        return null
    }
  } catch (err) {
    console.error('[embeddings] Failed to generate embedding:', err)
    return null
  }
}

/**
 * Build a rich text string from a property document to embed.
 * More descriptive text → better semantic search quality.
 */
export function buildPropertyEmbeddingText(doc: Record<string, any>): string {
  const parts: string[] = []

  const title = typeof doc.title === 'string' ? doc.title : doc.title?.en ?? ''
  const desc = typeof doc.description === 'string' ? doc.description : doc.description?.en ?? ''
  const shortDesc = typeof doc.shortDescription === 'string' ? doc.shortDescription : doc.shortDescription?.en ?? ''
  const location = doc.location?.name
    ? typeof doc.location.name === 'string' ? doc.location.name : doc.location.name?.en ?? ''
    : ''
  const type = doc.type?.title ?? doc.type ?? ''
  const purpose = doc.purpose ?? ''
  const bedrooms = doc.bedrooms != null ? `${doc.bedrooms} bedrooms` : ''
  const bathrooms = doc.bathrooms != null ? `${doc.bathrooms} bathrooms` : ''
  const price = doc.price != null ? `${doc.price} ${doc.currency ?? 'OMR'}` : ''

  if (title) parts.push(title)
  if (type) parts.push(type)
  if (purpose) parts.push(purpose === 'rent' ? 'for rent' : 'for sale')
  if (location) parts.push(`in ${location}`)
  if (bedrooms) parts.push(bedrooms)
  if (bathrooms) parts.push(bathrooms)
  if (price) parts.push(`priced at ${price}`)
  if (shortDesc) parts.push(shortDesc)
  if (desc) parts.push(desc.slice(0, 500))

  if (Array.isArray(doc.features) && doc.features.length > 0) {
    const featureNames = doc.features
      .map((f: any) => (typeof f === 'string' ? f : f.title || f.name || ''))
      .filter(Boolean)
    if (featureNames.length > 0) parts.push(`Features: ${featureNames.join(', ')}`)
  }

  if (Array.isArray(doc.amenities) && doc.amenities.length > 0) {
    const amenityNames = doc.amenities
      .map((a: any) => (typeof a === 'string' ? a : a.title || a.name || ''))
      .filter(Boolean)
    if (amenityNames.length > 0) parts.push(`Amenities: ${amenityNames.join(', ')}`)
  }

  return parts.join('. ')
}
