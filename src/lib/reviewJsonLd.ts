/**
 * Builds a schema.org JSON-LD object carrying an `AggregateRating` block for a
 * reviewable entity (property / project / agent). Returns `null` when there is
 * no approved rating yet, so callers can skip rendering the script entirely.
 *
 * URLs are passed as the canonical site path (e.g. `/properties/some-slug`);
 * schema.org tolerates relative URLs and they keep the payload portable across
 * environments.
 */
export type RatingSummaryLike = {
  average?: number | null
  count?: number | null
} | null | undefined

export function buildAggregateRatingJsonLd(opts: {
  schemaType: string
  name: string
  url: string
  summary?: RatingSummaryLike
}): Record<string, unknown> | null {
  const count = Number(opts.summary?.count ?? 0)
  const average = Number(opts.summary?.average ?? 0)
  if (!opts.name || count <= 0 || average <= 0) return null

  return {
    '@context': 'https://schema.org',
    '@type': opts.schemaType,
    name: opts.name,
    url: opts.url,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: Number(average.toFixed(1)),
      reviewCount: count,
      bestRating: 5,
      worstRating: 1,
    },
  }
}
