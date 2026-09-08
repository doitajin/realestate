import { authenticate } from './auth'
import { getPayload } from 'payload'
import type { Payload } from 'payload'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import type { Role } from '@/access'

/**
 * Route-layer authorization helpers for custom Next.js /api/* handlers.
 *
 * These are a SECONDARY guard that runs before any DB/collection call. The
 * AUTHORITATIVE authorization is enforced by the collection `access` functions in
 * `src/access/index.ts` (which are based on the user's `role` field). The route
 * layer re-checks ownership/role here so the custom handlers — which call Payload
 * with `overrideAccess: true` — do not accidentally widen access beyond what the
 * collection access allows.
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
 * Feature-based permission seam. Mirrors the collection `access` rules in
 * `src/access/index.ts` (super_admin/admin => all; agent => CRM/MGMT subset;
 * customer => self). Used as defense-in-depth in custom API handlers that call
 * Payload with `overrideAccess: true`.
 *
 * The authoritative authorization is still enforced by collection `access`
 * functions. This route-level check prevents accidentally widening access
 * beyond what the collection allows.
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
    'follow-ups',
    'lead-activities',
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

/**
 * Convenience: return a 401/403 response if the user lacks the given role.
 * Returns `null` when the user passes the check so you can do:
 *   const denied = guardRole(user, ['admin'])
 *   if (denied) return denied
 */
export function guardRole(user: any, roles: Role[], message?: string) {
  if (!user) return unauthorized()
  if (!requireRole(user, roles)) return forbidden(message)
  return null
}

/**
 * Convenience: return a 401/403 response if the user lacks the given feature
 * permission. Composes `requirePermission` with HTTP responses.
 */
export function guardPermission(user: any, feature: string, message?: string) {
  if (!user) return unauthorized()
  if (!requirePermission(user, feature)) return forbidden(message ?? `Feature '${feature}' not allowed.`)
  return null
}
