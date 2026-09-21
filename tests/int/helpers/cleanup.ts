import type { Payload } from 'payload'

/**
 * Delete every row an integration spec created, and **report** the ones that
 * would not go.
 *
 * A bare `.catch(() => undefined)` per delete hides exactly the failure that
 * matters: a row left behind keeps whatever it was written with, and a
 * `localized` field written as an object leaves `'{"en":"…"}'` sitting in the
 * shared dev DB, where the admin renders it as raw JSON. Callers should assert
 * the returned list is empty.
 *
 * Deletes run newest-first (reverse creation order) so a child row can never
 * block its parent on a foreign key.
 */
export async function deleteTracked(
  payload: Payload,
  created: Array<{ collection: string; id: number | string }>,
): Promise<string[]> {
  const failures: string[] = []

  for (const { collection, id } of [...created].reverse()) {
    try {
      await payload.delete({ collection: collection as any, id, overrideAccess: true } as any)
    } catch (err) {
      failures.push(`${collection}#${id} — ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (failures.length) {
    console.error(
      `[int-cleanup] ${failures.length} row(s) could not be deleted — the dev DB now holds test data:\n  ${failures.join('\n  ')}`,
    )
  }
  return failures
}
