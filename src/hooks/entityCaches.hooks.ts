/**
 * Invalidate the Next data-cache tags used by the public cached queries in
 * src/lib/cachedQueries.ts for the non-property entities (projects,
 * developers, locations, agents). Mirrors `revalidatePropertyCaches` in
 * property.hooks.ts: fires on every change; a TTL (≤5 min) bounds staleness
 * when this hook cannot run (e.g. seed scripts outside the Next runtime).
 *
 * Hook signatures take no arguments on purpose — Payload passes a full hook
 * args object that invalidation does not need.
 */

const revalidateTags = async (tags: string[]) => {
  try {
    const { revalidateTag } = await import('next/cache')
    // Next 16: 'max' = serve stale while fresh data revalidates in background.
    for (const tag of tags) revalidateTag(tag, 'max')
  } catch {
    // Not inside a Next request context (scripts/seed CLI) — TTL handles it.
  }
}

export const revalidateProjectCaches = async () => {
  await revalidateTags(['projects'])
}

export const revalidateDeveloperCaches = async () => {
  await revalidateTags(['developers'])
}

export const revalidateLocationCaches = async () => {
  await revalidateTags(['locations'])
}

export const revalidateAgentCaches = async () => {
  await revalidateTags(['agents'])
}

