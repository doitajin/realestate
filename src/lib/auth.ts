import { JWTAuthentication, type AuthStrategy, type Payload } from 'payload'
import { isMfaVerified, readCookie } from './mfaSession'

export function authHeaders(input: Headers | Record<string, any>): Headers {
  const headers = new Headers(input)
  // Preserve Origin / Fetch Metadata and MFA cookies. Never accept cross-site
  // cookie authentication merely because it was promoted to a JWT header.
  const token = readCookie(headers, 'payload-token')
  if (!headers.has('authorization') && token && headers.get('sec-fetch-site') !== 'cross-site') {
    headers.set('authorization', `JWT ${token}`)
  }
  headers.set('DisableAutologin', 'true')
  return headers
}

export function isActiveUser(user: { status?: string } | null | undefined) {
  return user?.status === 'active'
}

/** Only for the MFA challenge / settings and login redirects, never data access. */
export async function authenticateFirstFactor(payload: Payload, input: Headers | Record<string, any>): Promise<{ user: any }> {
  const headers = authHeaders(input)
  const { user } = await JWTAuthentication({ payload, headers })
  if (!user || user.collection !== 'users' || !isActiveUser(user)) return { user: null }
  // Hidden MFA material is fetched only after Payload has validated JWT + sid.
  const fullUser = await payload.findByID({
    collection: 'users', id: user.id, depth: 0, overrideAccess: true, showHiddenFields: true,
  })
  // Payload attaches `_sid` when `auth.useSessions` is enabled, but it is not on
  // the public `User` type returned by `JWTAuthentication`.
  const sid = (user as { _sid?: string })._sid
  const session = fullUser.sessions?.find((session) => session.id === sid)
  if (!isActiveUser(fullUser) || !sid || !session || Date.parse(session.expiresAt) <= Date.now()) return { user: null }
  return { user: { ...fullUser, collection: 'users', _sid: sid, _strategy: 'local-jwt' } }
}

/** Full authentication for all custom endpoints and server actions. */
export async function authenticate(payload: Payload, input: Headers | Record<string, any>): Promise<{ user: any }> {
  const headers = authHeaders(input)
  const { user } = await authenticateFirstFactor(payload, headers)
  if (!user || (user.mfaEnabled && !isMfaVerified(user, headers, payload.secret))) return { user: null }
  const { mfaSecret: _secret, ...safeUser } = user
  return { user: safeUser }
}

/** Payload invokes custom strategies before its built-in JWT fallback. */
export const sessionAuthStrategy: AuthStrategy = {
  name: 'active-mfa-session',
  async authenticate({ payload, headers }) {
    let result: { user: any } = { user: null }
    try {
      result = await authenticate(payload, headers)
    } finally {
      if (!result.user) {
        // A null strategy result otherwise falls through to local-jwt, undoing
        // the MFA/status decision. Remove credentials only on this rejected
        // request; public reads, login and password recovery remain available.
        headers.delete('authorization')
        const cookies = headers.get('cookie')?.split(';').filter((part) => !part.trim().startsWith('payload-token='))
        if (cookies?.length) headers.set('cookie', cookies.join(';'))
        else headers.delete('cookie')
        headers.set('DisableAutologin', 'true')
      }
    }
    return result
  },
}
