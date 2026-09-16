export const ACCESS_RANK: Record<string, number> = {
  public: 0, customer: 1, agent: 2, manager: 3, admin: 4, super_admin: 5,
}

/** Viewer rank. Anonymous, or an unrecognised role, sits at the floor. */
export function roleRank(role?: string | null): number {
  return ACCESS_RANK[role ?? 'public'] ?? 0
}

export function canReadDocument(accessLevel: unknown, role?: string | null): boolean {
  const required = typeof accessLevel === 'string' ? ACCESS_RANK[accessLevel] : undefined
  // Unknown or missing classifications fail closed, including legacy documents.
  return required !== undefined && roleRank(role) >= required
}

export function relationshipId(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) return relationshipId(value.id)
  return null
}
