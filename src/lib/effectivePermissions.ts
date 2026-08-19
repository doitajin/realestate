import type { Payload } from 'payload'

/**
 * Compute effective permissions for a user by unioning the permissions granted
 * to each of their active roles (spec §83, §84, §97). Reads the RBAC join
 * tables directly via Local API. Returns a sorted list of `feature.action`
 * strings plus the set of role slugs.
 */
export async function getEffectivePermissions(
  payload: Payload,
  user: { id?: any; role?: string; roles?: any[] | null } | null | undefined,
): Promise<{ roleSlugs: string[]; permissions: string[] }> {
  if (!user) return { roleSlugs: [], permissions: [] }

  // Resolve role ids: prefer the plugin `roles` relationship if present,
  // otherwise fall back to the legacy single `role` field.
  const roleRefs: any[] = Array.isArray((user as any).roles) ? (user as any).roles : []
  const roleIds: (string | number)[] = roleRefs.map((r) => (typeof r === 'object' ? r.id : r))
  if (roleIds.length === 0 && user.role) {
    // legacy single-role: find the matching role record by `key`/`name`
    const roleDocs = await payload
      .find({ collection: 'roles' as any, where: { key: { equals: user.role } }, limit: 1, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (roleDocs?.docs?.[0]) roleIds.push(roleDocs.docs[0].id)
  }

  const roleSlugs: string[] = []
  const permSet = new Set<string>()

  for (const rid of roleIds) {
    const role = await payload
      .findByID({ collection: 'roles' as any, id: rid as any, depth: 2, overrideAccess: true })
      .catch(() => null)
    if (!role) continue
    roleSlugs.push((role as any).key || (role as any).name || String(rid))
    const perms: any[] = (role as any).permissions || []
    for (const p of perms) {
      const perm = typeof p === 'object' ? p.permission ?? p : p
      if (!perm) continue
      const feature = typeof perm === 'object' ? perm.feature ?? perm.featureCode : undefined
      const action = typeof perm === 'object' ? perm.action ?? perm.actionCode : undefined
      if (feature && action) permSet.add(`${feature}.${action}`)
      else if (typeof perm === 'string') permSet.add(perm)
    }
  }

  return { roleSlugs, permissions: Array.from(permSet).sort() }
}
