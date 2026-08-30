/**
 * Qdrant Cloud client utilities.
 *
 * Wraps @qdrant/js-client-rest to provide:
 *   - ensureCollection()  — idempotent collection creation
 *   - upsertProperty()    — embed + upsert a property document
 *   - deleteProperty()    — remove a property vector
 *   - searchProperties()  — semantic search returning top-N results
 *
 * All functions return gracefully (null / empty array) when Qdrant is not
 * configured (QDRANT_URL / QDRANT_API_KEY unset), so the chatbot falls back
 * to raw listing injection seamlessly.
 */

import { QdrantClient } from '@qdrant/js-client-rest'
import { getAISettings } from '@/lib/ai/config'
import { generateEmbedding, buildPropertyEmbeddingText } from '@/lib/ai/embeddings'

// ─── Config ───────────────────────────────────────────────────────────────────

const QDRANT_URL = process.env.QDRANT_URL
const QDRANT_API_KEY = process.env.QDRANT_API_KEY
const COLLECTION = process.env.QDRANT_COLLECTION || 'properties'

export function isQdrantConfigured(): boolean {
  return Boolean(QDRANT_URL && QDRANT_API_KEY)
}

// ─── Singleton Client ─────────────────────────────────────────────────────────

let _client: QdrantClient | null = null

function getClient(): QdrantClient | null {
  if (!isQdrantConfigured()) return null
  if (!_client) {
    _client = new QdrantClient({
      url: QDRANT_URL!,
      apiKey: QDRANT_API_KEY!,
    })
  }
  return _client
}

// ─── Collection Management ────────────────────────────────────────────────────

let _collectionEnsured = false

/**
 * Create the Qdrant collection if it doesn't already exist.
 * Vector size is determined by the current AI provider.
 */
export async function ensureCollection(vectorSize?: number): Promise<void> {
  if (_collectionEnsured) return
  const client = getClient()
  if (!client) return

  const size = vectorSize ?? 768 // default to Google text-embedding-004

  try {
    const exists = await client.collectionExists(COLLECTION)
    if (!exists.exists) {
      await client.createCollection(COLLECTION, {
        vectors: {
          size,
          distance: 'Cosine',
        },
      })
      console.log(`[qdrant] Created collection "${COLLECTION}" (size=${size})`)
    }
    _collectionEnsured = true
  } catch (err) {
    console.error('[qdrant] Failed to ensure collection:', err)
  }
}

// ─── Property Sync ─────────────────────────────────────────────────────────────

export interface PropertySearchResult {
  id: string | number
  score: number
  slug: string
  title: string
  price: number | null
  currency: string
  bedrooms: number | null
  location: string
  purpose: string
  shortDescription: string
}

/**
 * Embed a property document and upsert it into Qdrant.
 * Safe to call on create and update — Qdrant upserts are idempotent.
 */
export async function upsertProperty(doc: Record<string, any>): Promise<void> {
  const client = getClient()
  if (!client) return

  const settings = await getAISettings().catch(() => null)
  if (!settings?.apiKey) {
    console.warn('[qdrant] upsertProperty skipped — AI not configured for embeddings')
    return
  }

  const text = buildPropertyEmbeddingText(doc)
  const embedding = await generateEmbedding(text, settings)
  if (!embedding) {
    console.warn(`[qdrant] upsertProperty skipped — embedding failed for property ${doc.id}`)
    return
  }

  await ensureCollection(embedding.length)

  const title = typeof doc.title === 'string' ? doc.title : doc.title?.en ?? 'Untitled'
  const shortDescription =
    typeof doc.shortDescription === 'string'
      ? doc.shortDescription
      : doc.shortDescription?.en ?? ''
  const location = doc.location?.name
    ? typeof doc.location.name === 'string'
      ? doc.location.name
      : doc.location.name?.en ?? 'Oman'
    : 'Oman'

  try {
    await client.upsert(COLLECTION, {
      wait: true,
      points: [
        {
          id: String(doc.id),
          vector: embedding,
          payload: {
            slug: doc.slug ?? '',
            title,
            shortDescription,
            price: doc.price ?? null,
            currency: doc.currency ?? 'OMR',
            bedrooms: doc.bedrooms ?? null,
            bathrooms: doc.bathrooms ?? null,
            area: doc.builtUpArea ?? doc.plotArea ?? null,
            location,
            purpose: doc.purpose ?? 'sale',
            status: doc.status ?? 'published',
          },
        },
      ],
    })
    console.log(`[qdrant] Upserted property "${title}" (${doc.id})`)
  } catch (err) {
    console.error(`[qdrant] Failed to upsert property ${doc.id}:`, err)
  }
}

/**
 * Remove a property's vector from Qdrant (called on archive/delete).
 */
export async function deleteProperty(id: string): Promise<void> {
  const client = getClient()
  if (!client) return

  try {
    await client.delete(COLLECTION, {
      wait: true,
      points: [String(id)],
    })
    console.log(`[qdrant] Deleted property vector for id=${id}`)
  } catch (err) {
    console.error(`[qdrant] Failed to delete property ${id}:`, err)
  }
}

// ─── Semantic Search ───────────────────────────────────────────────────────────

/**
 * Embed the query and search Qdrant for the top-N most semantically
 * similar published properties.
 *
 * Returns an empty array if Qdrant is not configured or on any error,
 * so callers can fall back gracefully to raw listing injection.
 */
export async function searchProperties(
  query: string,
  limit = 5,
): Promise<PropertySearchResult[]> {
  const client = getClient()
  if (!client) return []

  const settings = await getAISettings().catch(() => null)
  if (!settings?.apiKey) return []

  const embedding = await generateEmbedding(query, settings)
  if (!embedding) return []

  try {
    const response = await client.query(COLLECTION, {
      query: embedding,
      limit,
      with_payload: true,
      filter: {
        must: [
          { key: 'status', match: { value: 'published' } },
        ],
      },
    })

    const points = response?.points ?? []

    return points.map((r: any) => ({
      id: r.id,
      score: r.score ?? 0,
      slug: String(r.payload?.slug ?? ''),
      title: String(r.payload?.title ?? 'Untitled'),
      price: (r.payload?.price as number) ?? null,
      currency: String(r.payload?.currency ?? 'OMR'),
      bedrooms: (r.payload?.bedrooms as number) ?? null,
      location: String(r.payload?.location ?? 'Oman'),
      purpose: String(r.payload?.purpose ?? 'sale'),
      shortDescription: String(r.payload?.shortDescription ?? ''),
    }))
  } catch (err) {
    console.error('[qdrant] searchProperties failed:', err)
    return []
  }
}
