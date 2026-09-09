// Small, dependency-free helpers for building dashboard chart datasets.
// These run on the server and return plain, serializable objects that are
// passed as props into the client-side chart components in `@/components/charts`.

/** Year+month key (e.g. "2026-09") for an ISO date string, or null. */
export function ymKey(iso?: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Last `n` months as { key: "YYYY-MM", label: localized short month }. */
export function lastMonths(n: number, locale: string): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString(locale, { month: 'short' }),
    })
  }
  return out
}

/** Count docs by a field, returned as a sorted [{ label, value }] series. */
export function groupCount(
  docs: Record<string, any>[],
  field: string,
): { label: string; value: number }[] {
  const map = new Map<string, number>()
  for (const d of docs) {
    const k = d?.[field] ?? 'unknown'
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  return Array.from(map.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}
