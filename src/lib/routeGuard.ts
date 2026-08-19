import { authenticate } from './auth'
import { getPayload } from 'payload'
import type { Payload } from 'payload'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import type { Role } from '@/access'

/**
 * Route-layer authorization helpers for custom Next.js /api/* handlers.
 *
 * These are a FAST SECONDARY guard that runs before any DB/collection call.
 * The authoritative authorization is enforced by the @zealamic/payload-plugin-rbac
 * plugin on the underlying collection operations (see src/access/index.ts, Phase 2).
 *
 * The route layer stays role-based because route handlers only have `NextRequest`
 * + `payload.auth()` (no full Payload `req` for `getPermissionAccess`). The single
 * seam to upgrade to plugin permissions later is `requirePermission` below.
 */

export type UserLike = { id?: any; role?: Role; [k: string]: any } | null | undefined

/** Resolve the authenticated user from the request. Returns null if not logged in. */
export async function getAuthedUser(payload: Payload): Promise<UserLike> {
  const { user } = await authenticate(payload, await headers())
  return (user as UserLike) ?? null
}

export function unauthorized(message = 'Authentication required.') {
  return NextResponse.json({ error: message }, { status: 401 })
}

export function forbidden(message = 'Not allowed.') {
  return NextResponse.json({ error: message }, { status: 403 })
}

/** Legacy role-based gate. Preserves existing per-route behavior. */
export function requireRole(user: any, roles: Role[]): boolean {
  return !!user && !!user.role && roles.includes(user.role)
}

/**
 * Permission seam. Currently delegates to a role mapping that mirrors the seeded
 * grants (super_admin/admin => all; agent => CRM/MGMT subset; customer => self).
 * To switch to the plugin matrix, build a Payload `req` from `payload` + `user`
 * and call `getPermissionAccess({ req, featureCode, actionCode })`.
 */
const ROLE_FEATURE_ALLOW: Record<Role, string[]> = {
  super_admin: ['*'],
  admin: ['*'],
  agent: [
    'properties',
    'projects',
    'developers',
    'locations',
    'amenities',
    'agents',
    'media',
    'leads',
    'enquiries',
    'viewings',
    'favorites',
    'saved-searches',
    'notifications',
    'agent-applications',
    'customers',
  ],
  customer: ['favorites', 'saved-searches', 'notifications', 'enquiries', 'viewings', 'users'],
}

export function requirePermission(user: any, feature: string): boolean {
  if (!user || !user.role) return false
  const allowed = ROLE_FEATURE_ALLOW[user.role as Role] ?? []
  return allowed.includes('*') || allowed.includes(feature)
}

/** Convenience: return a 401/403 response if the user lacks the given role. */
export function guardRole(user: any, roles: Role[], message?: string) {
  if (!user) return unauthorized()
  if (!requireRole(user, roles)) return forbidden(message)
  return null
}
